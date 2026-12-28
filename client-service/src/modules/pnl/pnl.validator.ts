import * as v from "valibot";

// The summary is always for the logged-in user, so a userId (or anything else) in the query is
// rejected rather than silently ignored.
export const mySummaryQuerySchema = v.strictObject({}, "This endpoint takes no query parameters");
