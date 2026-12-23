using FluentAssertions;
using NSubstitute;
using Paddokk.Core.Common.Pagination;
using Paddokk.Core.Features.Users.Queries.SearchUsers;
using Paddokk.Core.Interfaces;
using Paddokk.Core.Models.DTOs.User;
using Paddokk.Core.Models.Entities;

namespace Paddokk.Tests.Features.Users.Queries;

public class SearchUsersHandlerTests
{
    private readonly IUserRepository _userRepository = Substitute.For<IUserRepository>();
    private readonly IActorResolver _actor = Substitute.For<IActorResolver>();
    private readonly SearchUsersHandler _handler;

    public SearchUsersHandlerTests()
    {
        _handler = new SearchUsersHandler(_userRepository, _actor);
    }

    private static UserProfileProjection Projection(string username) =>
        new(
            new ApplicationUser { Id = username, Username = username, DisplayName = username, FirstName = "F" },
            CarCount: 0,
            JourneyCount: 0,
            FollowerCount: 0,
            FollowingCount: 0,
            IsFollowedByMe: false);

    private void SeedRepository(int total, params UserProfileProjection[] items) =>
        _userRepository
            .SearchUsersAsync(Arg.Any<string>(), Arg.Any<string?>(), Arg.Any<int>(), Arg.Any<int>(), Arg.Any<CancellationToken>())
            .Returns(((IReadOnlyList<UserProfileProjection>)items.ToList(), total));

    [Fact]
    public async Task Handle_TermMatches_ReturnsMappedUsers()
    {
        // Arrange
        _actor.IsAuthenticated.Returns(true);
        _actor.UserId.Returns("me");
        SeedRepository(2, Projection("alice"), Projection("alicia"));

        // Act
        var result = await _handler.Handle(new SearchUsersQuery("ali"), CancellationToken.None);

        // Assert
        result.IsSuccess.Should().BeTrue();
        result.Value!.Items.Select(u => u.Username).Should().Equal("alice", "alicia");
        result.Value.TotalCount.Should().Be(2);
    }

    [Fact]
    public async Task Handle_RepositoryReturnsExactMatchFirst_PreservesOrder()
    {
        // Arrange — the repository owns exact-username-first ordering; the handler must not reorder it
        _actor.IsAuthenticated.Returns(false);
        SeedRepository(3, Projection("bob"), Projection("bobby"), Projection("abob"));

        // Act
        var result = await _handler.Handle(new SearchUsersQuery("bob"), CancellationToken.None);

        // Assert
        result.Value!.Items.Select(u => u.Username).Should().Equal("bob", "bobby", "abob");
    }

    [Theory]
    [InlineData("")]
    [InlineData("a")]
    [InlineData(" a ")]
    [InlineData("   ")]
    public async Task Handle_TermShorterThanMinimum_ReturnsEmptyWithoutQueryingRepository(string term)
    {
        // Arrange
        _actor.IsAuthenticated.Returns(false);

        // Act
        var result = await _handler.Handle(new SearchUsersQuery(term), CancellationToken.None);

        // Assert
        result.IsSuccess.Should().BeTrue();
        result.Value!.Items.Should().BeEmpty();
        result.Value.TotalCount.Should().Be(0);
        result.Value.HasNextPage.Should().BeFalse();
        await _userRepository.DidNotReceiveWithAnyArgs()
            .SearchUsersAsync(default!, default, default, default, default);
    }

    [Fact]
    public async Task Handle_TermAtMinimumLength_QueriesRepository()
    {
        // Arrange
        _actor.IsAuthenticated.Returns(false);
        SeedRepository(0);

        // Act
        await _handler.Handle(new SearchUsersQuery("ab"), CancellationToken.None);

        // Assert
        await _userRepository.Received(1)
            .SearchUsersAsync("ab", Arg.Any<string?>(), Arg.Any<int>(), Arg.Any<int>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_TermWithSurroundingWhitespace_PassesTrimmedTermToRepository()
    {
        // Arrange
        _actor.IsAuthenticated.Returns(false);
        SeedRepository(0);

        // Act
        await _handler.Handle(new SearchUsersQuery("  bob  "), CancellationToken.None);

        // Assert
        await _userRepository.Received(1)
            .SearchUsersAsync("bob", Arg.Any<string?>(), Arg.Any<int>(), Arg.Any<int>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_AnonymousActor_SucceedsWithNullActorUserId()
    {
        // Arrange
        _actor.IsAuthenticated.Returns(false);
        SeedRepository(1, Projection("alice"));

        // Act
        var result = await _handler.Handle(new SearchUsersQuery("alice"), CancellationToken.None);

        // Assert
        result.IsSuccess.Should().BeTrue();
        result.Value!.Items.Should().HaveCount(1);
        await _userRepository.Received(1)
            .SearchUsersAsync("alice", null, Arg.Any<int>(), Arg.Any<int>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_AuthenticatedActor_PassesActorUserIdToRepository()
    {
        // Arrange
        _actor.IsAuthenticated.Returns(true);
        _actor.UserId.Returns("me");
        SeedRepository(0);

        // Act
        await _handler.Handle(new SearchUsersQuery("alice"), CancellationToken.None);

        // Assert
        await _userRepository.Received(1)
            .SearchUsersAsync("alice", "me", Arg.Any<int>(), Arg.Any<int>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_MorePagesRemaining_ReportsNextPage()
    {
        // Arrange
        _actor.IsAuthenticated.Returns(false);
        SeedRepository(40, Projection("alice"));

        // Act
        var result = await _handler.Handle(new SearchUsersQuery("alice", Page: 1, PageSize: 20), CancellationToken.None);

        // Assert
        result.Value!.HasNextPage.Should().BeTrue();
    }

    [Fact]
    public async Task Handle_ExactPageMultiple_LastPageHasNoNextPage()
    {
        // Arrange
        _actor.IsAuthenticated.Returns(false);
        SeedRepository(40, Projection("alice"));

        // Act
        var result = await _handler.Handle(new SearchUsersQuery("alice", Page: 2, PageSize: 20), CancellationToken.None);

        // Assert
        result.Value!.HasNextPage.Should().BeFalse();
    }

    [Fact]
    public async Task Handle_PageBelowMinimum_NormalizesToFirstPage()
    {
        // Arrange
        _actor.IsAuthenticated.Returns(false);
        SeedRepository(0);

        // Act
        var result = await _handler.Handle(new SearchUsersQuery("alice", Page: 0), CancellationToken.None);

        // Assert
        result.Value!.Page.Should().Be(PaginationDefaults.MinPage);
    }

    [Fact]
    public async Task Handle_PageSizeAboveMax_NormalizesToMax()
    {
        // Arrange
        _actor.IsAuthenticated.Returns(false);
        SeedRepository(0);

        // Act
        var result = await _handler.Handle(
            new SearchUsersQuery("alice", PageSize: PaginationDefaults.MaxPageSize + 50), CancellationToken.None);

        // Assert
        result.Value!.PageSize.Should().Be(PaginationDefaults.MaxPageSize);
    }

    [Fact]
    public void Validator_TermLongerThanUsernameAndDisplayNameMax_Fails()
    {
        // Arrange
        var validator = new SearchUsersValidator();

        // Act
        var result = validator.Validate(new SearchUsersQuery(new string('a', 101)));

        // Assert
        result.IsValid.Should().BeFalse();
    }
}
