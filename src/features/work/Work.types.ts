/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

export interface WorkAlias {
    id: string;
    workId: string;
    alias: string;
    normalizedAlias: string;
    source: string;
    confidence: number;
}

export interface WorkSourceEntry {
    id: string;
    workId: string;
    mangaId: string | number;
    sourceId: string;
    sourceName: string;
    sourceIconUrl: string | null;
    sourceMangaId: string;
    sourceTitle: string;
    normalizedSourceTitle: string;
    chaptersCount: number;
    lastChapter: number | null;
    lastUpdate: number | null;
    language: string;
    matchScore: number;
    qualityScore: number;
    thumbnailUrl: string | null;
    recommended: boolean;
}

export interface Work {
    id: string;
    canonicalTitle: string;
    normalizedTitle: string;
    coverUrl: string | null;
    type: string;
    status: string;
    createdAt: number;
    updatedAt: number;
    confidenceScore: number;
    searchScore: number | null;
    recommendedSourceId: string | null;
    aliases: WorkAlias[];
    sources: WorkSourceEntry[];
}

export interface WorkSearchResult {
    query: string;
    normalizedQuery: string;
    works: Work[];
    searchedSources: number;
    matchedSources: number;
}
