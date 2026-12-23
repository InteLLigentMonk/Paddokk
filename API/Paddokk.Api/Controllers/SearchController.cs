using Asp.Versioning;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Paddokk.Core.Common.Pagination;
using Paddokk.Core.Features.Users.Queries.SearchUsers;
using Paddokk.Core.Models.DTOs.User;

namespace Paddokk.Api.Controllers;

[ApiVersion(1)]
[Route("api/v{v:apiVersion}/[controller]")]
public class SearchController(ISender sender) : ApiControllerBase
{
    [HttpGet("users")]
    [AllowAnonymous]
    [EnableRateLimiting("reads")]
    [EndpointSummary("Trigram fuzzy search on username and display name (min 2 chars, exact username first)")]
    public async Task<ActionResult<PagedResult<UserDto>>> SearchUsers(
        [FromQuery] string term = "",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = PaginationDefaults.DefaultPageSize,
        CancellationToken ct = default)
    {
        var result = await sender.Send(new SearchUsersQuery(term, page, pageSize), ct);
        return OkOrError(result);
    }
}
