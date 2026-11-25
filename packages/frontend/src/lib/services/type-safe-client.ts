import { makeTypeSafeClient } from "@jeopardy/recognition-sdk";

import {
  TYPE_SAFE_CLIENT_BASE_URL,
  TYPE_SAFE_CLIENT_MODEL,
} from "#lib/config.ts";

export const typeSafeClient = makeTypeSafeClient(
  TYPE_SAFE_CLIENT_BASE_URL,
  TYPE_SAFE_CLIENT_MODEL,
);
