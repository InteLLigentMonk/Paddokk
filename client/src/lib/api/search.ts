import { createServerFn } from "@tanstack/react-start";
import { SearchSearchUsersQueryParams } from "@/generated/api-zod/search/search.zod";
import { searchSearchUsers } from "@/generated/api/search/search";

export const searchUsersFn = createServerFn({ method: "GET" })
  .inputValidator(SearchSearchUsersQueryParams)
  .handler(async ({ data }) => await searchSearchUsers(data));
