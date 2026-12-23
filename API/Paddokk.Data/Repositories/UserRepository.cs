using Microsoft.EntityFrameworkCore;
using Paddokk.Core.Common.Pagination;
using Paddokk.Core.Interfaces;
using Paddokk.Core.Models.DTOs.User;
using Paddokk.Core.Models.Entities;

namespace Paddokk.Data.Repositories;

public class UserRepository(PaddokkDbContext db) : IUserRepository
{
    private const double SearchSimilarityThreshold = 0.5;

    private readonly PaddokkDbContext _db = db;

    public Task<UserProfileProjection?> GetProfileByIdAsync(string userId, string? actorUserId, CancellationToken cancellationToken) =>
        ProjectProfileAsync(_db.Users.Where(u => u.Id == userId), actorUserId, cancellationToken);

    public Task<UserProfileProjection?> GetProfileByEmailAsync(string email, string? actorUserId, CancellationToken cancellationToken) =>
        ProjectProfileAsync(_db.Users.Where(u => u.Email == email), actorUserId, cancellationToken);

    public Task<UserProfileProjection?> GetProfileByUsernameAsync(string username, string? actorUserId, CancellationToken cancellationToken) =>
        ProjectProfileAsync(_db.Users.Where(u => u.Username == username), actorUserId, cancellationToken);

    // Counts become correlated COUNT subqueries; follower/following respect the UserFollow
    // soft-delete query filter (both sides), so a soft-deleted user drops out of the totals.
    private static Task<UserProfileProjection?> ProjectProfileAsync(
        IQueryable<ApplicationUser> query, string? actorUserId, CancellationToken cancellationToken) =>
        query
            .AsNoTracking()
            .Select(u => new UserProfileProjection(
                u,
                u.Cars.Count,
                u.Journeys.Count,
                u.Followers.Count(f => f.IsActive),
                u.Following.Count(f => f.IsActive),
                actorUserId != null && u.Followers.Any(f => f.FollowerId == actorUserId && f.IsActive)))
            .FirstOrDefaultAsync(cancellationToken);

    public async Task<ApplicationUser?> GetByIdAsync(string userId, CancellationToken cancellationToken)
    {
        return await _db.Users
            .Include(u => u.Cars)
            .Include(u => u.Journeys)
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
    }

    public async Task<ApplicationUser?> GetByEmailAsync(string email, CancellationToken cancellationToken)
    {
        return await _db.Users
            .Include(u => u.Cars)
            .Include(u => u.Journeys)
            .FirstOrDefaultAsync(u => u.Email == email, cancellationToken);
    }

    public async Task<ApplicationUser?> GetByUsernameAsync(string username, CancellationToken cancellationToken)
    {
        return await _db.Users
            .Include(u => u.Cars)
            .Include(u => u.Journeys)
            .FirstOrDefaultAsync(u => u.Username == username, cancellationToken);
    }

    public async Task<(IReadOnlyList<UserProfileProjection> Items, int TotalCount)> SearchUsersAsync(
        string term, string? actorUserId, int page, int pageSize, CancellationToken cancellationToken)
    {
        var (p, s) = PaginationDefaults.Normalize(page, pageSize);
        var lowerTerm = term.ToLower();

        var matches = _db.Users
            .AsNoTracking()
            .Where(u => !u.IsDeleted &&
                (u.Username.ToLower() == lowerTerm ||
                 EF.Functions.TrigramsWordSimilarity(term, u.Username) >= SearchSimilarityThreshold ||
                 EF.Functions.TrigramsWordSimilarity(term, u.DisplayName) >= SearchSimilarityThreshold));

        var total = await matches.CountAsync(cancellationToken);

        // Exact username first, then closest trigram match (smaller distance = better), stable by Id.
        var items = await matches
            .OrderBy(u => u.Username.ToLower() == lowerTerm ? 0 : 1)
            .ThenBy(u => Math.Min(
                EF.Functions.TrigramsWordSimilarityDistance(term, u.Username),
                EF.Functions.TrigramsWordSimilarityDistance(term, u.DisplayName)))
            .ThenBy(u => u.Id)
            .Skip((p - 1) * s)
            .Take(s)
            .Select(u => new UserProfileProjection(
                u,
                u.Cars.Count,
                u.Journeys.Count,
                u.Followers.Count(f => f.IsActive),
                u.Following.Count(f => f.IsActive),
                actorUserId != null && u.Followers.Any(f => f.FollowerId == actorUserId && f.IsActive)))
            .ToListAsync(cancellationToken);

        return (items, total);
    }

    public async Task<bool> UsernameExistsAsync(string username, CancellationToken cancellationToken)
    {
        return await _db.Users.AnyAsync(u => u.Username == username, cancellationToken)
            || await UsernameIsReservedAsync(username, cancellationToken);
    }

    public async Task<bool> UsernameIsReservedAsync(string username, CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        return await _db.ReservedUsernames
            .AnyAsync(r => r.Slug == username && r.ReleaseAfter > now, cancellationToken);
    }

    public async Task ReserveUsernameAsync(ReservedUsername reservation, CancellationToken cancellationToken)
    {
        _db.ReservedUsernames.Add(reservation);
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task CreateAsync(ApplicationUser user, CancellationToken cancellationToken)
    {
        _db.Users.Add(user);
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task UpdateAsync(ApplicationUser user, CancellationToken cancellationToken)
    {
        _db.Users.Update(user);
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task SoftDeleteAsync(string userId, CancellationToken cancellationToken)
    {
        await _db.Users
            .Where(u => u.Id == userId)
            .ExecuteUpdateAsync(u => u
            .SetProperty(p => p.IsDeleted, true)
            .SetProperty(p => p.DeletedAt, DateTime.UtcNow), cancellationToken);
    }
}
