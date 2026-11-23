import { makeTypeSafeClient } from "@jeopardy/recognition-sdk";

const BASE_URL = "http://localhost:1234";

const CLIENT_MODEL = "clef-flash-pollard";

export const typeSafeClient = makeTypeSafeClient(BASE_URL, CLIENT_MODEL);
