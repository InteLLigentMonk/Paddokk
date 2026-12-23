using FluentValidation;

namespace Paddokk.Core.Features.Users.Queries.SearchUsers;

public class SearchUsersValidator : AbstractValidator<SearchUsersQuery>
{
    // Longest searchable column is DisplayName (100 chars).
    public const int MaximumTermLength = 100;

    public SearchUsersValidator()
    {
        RuleFor(x => x.Term)
            .NotNull()
            .MaximumLength(MaximumTermLength);
    }
}
