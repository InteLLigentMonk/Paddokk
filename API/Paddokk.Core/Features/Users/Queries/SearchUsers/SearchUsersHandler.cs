using MediatR;
using Paddokk.Core.Common.Pagination;
using Paddokk.Core.Interfaces;
using Paddokk.Core.Models;
using Paddokk.Core.Models.DTOs.User;

namespace Paddokk.Core.Features.Users.Queries.SearchUsers;

public sealed class SearchUsersHandler(IUserRepository users, IActorResolver actor)
    : IRequestHandler<SearchUsersQuery, Result<PagedResult<UserDto>>>
{
    public const int MinimumTermLength = 2;

    public async Task<Result<PagedResult<UserDto>>> Handle(SearchUsersQuery query, CancellationToken ct)
    {
        var term = query.Term.Trim();

        // Too-short terms match nearly everything under trigram similarity; skip the query.
        if (term.Length < MinimumTermLength)
        {
            return Result<PagedResult<UserDto>>.Success(PagedResult<UserDto>.Empty(query.Page, query.PageSize));
        }

        var actorUserId = actor.IsAuthenticated ? actor.UserId : null;

        var (items, total) = await users.SearchUsersAsync(term, actorUserId, query.Page, query.PageSize, ct);

        var dtos = items.Select(UserMapping.ToDto).ToList();

        return Result<PagedResult<UserDto>>.Success(
            PagedResult<UserDto>.Create(dtos, total, query.Page, query.PageSize));
    }
}
