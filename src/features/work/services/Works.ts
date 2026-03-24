/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { requestManager } from '@/lib/requests/RequestManager.ts';
import type { Work, WorkSearchResult, WorkSourceEntry } from '@/features/work/Work.types.ts';

const parseJsonResponse = async <T>(responsePromise: Promise<Response>): Promise<T> => {
    const response = await responsePromise;
    return (await response.json()) as T;
};

export const Works = {
    search: (query: string) =>
        parseJsonResponse<WorkSearchResult>(
            requestManager
                .getClient()
                .get(requestManager.getValidUrlFor(`search?${new URLSearchParams({ q: query }).toString()}`)),
        ),
    get: (workId: string) =>
        parseJsonResponse<Work>(requestManager.getClient().get(requestManager.getValidUrlFor(`work/${workId}`))),
    getSources: (workId: string) =>
        parseJsonResponse<WorkSourceEntry[]>(
            requestManager.getClient().get(requestManager.getValidUrlFor(`work/${workId}/sources`)),
        ),
};
