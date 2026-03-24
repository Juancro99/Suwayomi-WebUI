/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { StringParam, useQueryParam } from 'use-query-params';
import { AppbarSearch } from '@/base/components/AppbarSearch.tsx';
import { EmptyViewAbsoluteCentered } from '@/base/components/feedback/EmptyViewAbsoluteCentered.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { ListCardAvatar } from '@/base/components/lists/cards/ListCardAvatar.tsx';
import { ListCardContent } from '@/base/components/lists/cards/ListCardContent.tsx';
import { useDebounce } from '@/base/hooks/useDebounce.ts';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { SearchParam } from '@/base/Base.types.ts';
import { defaultPromiseErrorHandler } from '@/lib/DefaultPromiseErrorHandler.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { translateExtensionLanguage } from '@/features/extension/Extensions.utils.ts';
import { useAppTitleAndAction } from '@/features/navigation-bar/hooks/useAppTitleAndAction.ts';
import type { Work, WorkSearchResult, WorkSourceEntry } from '@/features/work/Work.types.ts';
import { Works } from '@/features/work/services/Works.ts';

const TRIGGER_SEARCH_THRESHOLD = 1000;

const workTypeLabel = (type: string, fallback: string) => {
    switch (type) {
        case 'manga':
            return 'Manga';
        case 'manhwa':
            return 'Manhwa';
        case 'manhua':
            return 'Manhua';
        default:
            return fallback;
    }
};

const workStatusLabel = (status: string, fallback: string) => {
    switch (status) {
        case 'ongoing':
            return 'Ongoing';
        case 'completed':
            return 'Completed';
        default:
            return fallback;
    }
};

const getRecommendedSource = (work: Work): WorkSourceEntry | undefined =>
    work.sources.find((source) => source.id === work.recommendedSourceId) ?? work.sources[0];

const WorkSearchCard = ({ work }: { work: Work }) => {
    const recommendedSource = getRecommendedSource(work);
    const visibleAliases = work.aliases.slice(0, 3).map(({ alias }) => alias);

    return (
        <Card>
            <ListCardContent sx={{ alignItems: 'flex-start' }}>
                <ListCardAvatar
                    iconUrl={work.coverUrl ? requestManager.getValidImgUrlFor(work.coverUrl) : ''}
                    alt={work.canonicalTitle}
                    slots={{
                        spinnerImageProps: {
                            ignoreQueue: true,
                        },
                    }}
                />
                <Stack sx={{ flexGrow: 1, minWidth: 0 }} spacing={1}>
                    <Box>
                        <Typography variant="h6" component="h3" sx={{ wordBreak: 'break-word' }}>
                            {work.canonicalTitle}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {`${work.sources.length} sources`}
                            {recommendedSource ? ` | Recommended: ${recommendedSource.sourceName}` : ''}
                        </Typography>
                    </Box>

                    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                        <Chip size="small" label={workTypeLabel(work.type, 'Unknown type')} />
                        <Chip size="small" label={workStatusLabel(work.status, 'Unknown status')} />
                        {recommendedSource && (
                            <Chip size="small" color="success" label={translateExtensionLanguage(recommendedSource.language)} />
                        )}
                        {work.searchScore !== null && (
                            <Chip size="small" variant="outlined" label={`Score ${Math.round(work.searchScore)}`} />
                        )}
                    </Stack>

                    {!!visibleAliases.length && (
                        <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                            Aliases: {visibleAliases.join(' | ')}
                        </Typography>
                    )}

                    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                        <Button
                            size="small"
                            variant="contained"
                            component={Link}
                            to={AppRoutes.work.childRoutes.detail.path(work.id)}
                        >
                            View sources
                        </Button>
                        {recommendedSource && (
                            <Button
                                size="small"
                                variant="outlined"
                                component={Link}
                                to={AppRoutes.manga.path(recommendedSource.mangaId)}
                            >
                                Open recommended
                            </Button>
                        )}
                    </Stack>
                </Stack>
            </ListCardContent>
        </Card>
    );
};

export const WorkSearch: React.FC = () => {
    const [query] = useQueryParam(SearchParam.QUERY, StringParam);
    const searchString = useDebounce(query, TRIGGER_SEARCH_THRESHOLD);

    const [result, setResult] = useState<WorkSearchResult | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<unknown>(null);

    useAppTitleAndAction('Search', <AppbarSearch isClosable={false} />, []);

    useEffect(() => {
        if (!searchString) {
            setResult(null);
            setError(null);
            setIsLoading(false);
            return;
        }

        let active = true;

        setIsLoading(true);
        setError(null);

        Works.search(searchString)
            .then((response) => {
                if (!active) {
                    return;
                }

                setResult(response);
                setIsLoading(false);
            })
            .catch((fetchError) => {
                if (!active) {
                    return;
                }

                setError(fetchError);
                setIsLoading(false);
            });

        return () => {
            active = false;
        };
    }, [searchString]);

    const works = result?.works ?? [];
    const searchSummary = useMemo(() => {
        if (!result) {
            return '';
        }

        return `${result.matchedSources} matches from ${result.searchedSources} searched sources`;
    }, [result]);

    const retrySearch = () => {
        if (!searchString) {
            return Promise.resolve();
        }

        setIsLoading(true);
        setError(null);

        return Works.search(searchString)
            .then((response) => {
                setResult(response);
                setIsLoading(false);
            })
            .catch((fetchError) => {
                setError(fetchError);
                setIsLoading(false);
                throw fetchError;
            });
    };

    if (!query) {
        return <EmptyViewAbsoluteCentered message="Search a manga, manhwa or manhua" />;
    }

    if (isLoading) {
        return <LoadingPlaceholder />;
    }

    if (error) {
        return (
            <EmptyViewAbsoluteCentered
                message="Could not search"
                messageExtra={getErrorMessage(error)}
                retry={() => retrySearch().catch(defaultPromiseErrorHandler('WorkSearch::retry'))}
            />
        );
    }

    if (!works.length) {
        return <EmptyViewAbsoluteCentered message="No works found" messageExtra={searchSummary} />;
    }

    return (
        <Stack spacing={2} sx={{ p: 2 }}>
            <Box>
                <Typography variant="body2" color="text.secondary">
                    {searchSummary}
                </Typography>
            </Box>

            {works.map((work) => (
                <WorkSearchCard key={work.id} work={work} />
            ))}
        </Stack>
    );
};
