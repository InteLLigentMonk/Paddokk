using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Paddokk.Data.Migrations
{
    /// <inheritdoc />
    [DbContext(typeof(PaddokkDbContext))]
    [Migration("20261223160000_AddUsersTrigramSearch")]
    public partial class AddUsersTrigramSearch : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("CREATE EXTENSION IF NOT EXISTS pg_trgm;");
            migrationBuilder.Sql(@"CREATE INDEX ix_users_username_trgm ON ""Users"" USING GIN (""Username"" gin_trgm_ops);");
            migrationBuilder.Sql(@"CREATE INDEX ix_users_displayname_trgm ON ""Users"" USING GIN (""DisplayName"" gin_trgm_ops);");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP INDEX IF EXISTS ix_users_displayname_trgm;");
            migrationBuilder.Sql("DROP INDEX IF EXISTS ix_users_username_trgm;");
        }
    }
}
