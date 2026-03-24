/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Avatar from '@mui/material/Avatar';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ListCardAvatar } from '@/base/components/lists/cards/ListCardAvatar.tsx';
import { ListCardContent } from '@/base/components/lists/cards/ListCardContent.tsx';
import { EmptyViewAbsoluteCentered } from '@/base/components/feedback/EmptyViewAbsoluteCentered.tsx';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { translateExtensionLanguage } from '@/features/extension/Extensions.utils.ts';
import { useAppTitleAndAction } from '@/features/navigation-bar/hooks/useAppTitleAndAction.ts';
import type { Work as WorkType, WorkSourceEntry } from '@/features/work/Work.types.ts';
import { Works } from '@/features/work/services/Works.ts';

const formatTimestamp = (timestamp: number | null, fallback: string): string => {
    if (!timestamp) {
        return fallback;
    }

    const normalizedTimestamp = timestamp > 10_000_000_000 ? timestamp : timestamp * 1000;

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(normalizedTimestamp);
};

const getRecommendedSource = (work: WorkType): WorkSourceEntry | undefined =>
    work.sources.find((source) => source.id === work.recommendedSourceId) ?? work.sources[0];

const shouldShowSourceTitle = (workTitle: string, sourceTitle: string): boolean =>
    workTitle.trim().toLocaleLowerCase() !== sourceTitle.trim().toLocaleLowerCase();

const SourceEntryCard = ({ source, workTitle }: { source: WorkSourceEntry; workTitle: string }) => {
    const showSourceTitle = shouldShowSourceTitle(workTitle, source.sourceTitle);

    return (
        <Card>
            <CardActionArea component={Link} to={AppRoutes.manga.path(source.mangaId)}>
                <ListCardContent sx={{ alignItems: 'flex-start' }}>
                    <Avatar
                        src={source.sourceIconUrl ? requestManager.getValidImgUrlFor(source.sourceIconUrl) : undefined}
                        alt={source.sourceName}
                        sx={{ width: 44, height: 44, mt: 0.5 }}
                    >
                        {source.sourceName.slice(0, 1).toUpperCase()}
                    </Avatar>
                    <Stack sx={{ flexGrow: 1, minWidth: 0 }} spacing={1}>
                        <Box>
                            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 0.5 }}>
                                <Typography variant="h6" component="h3" sx={{ wordBreak: 'break-word' }}>
                                    {source.sourceName}
                                </Typography>
                                {source.recommended && <Chip size="small" color="success" label="Recommended" />}
                            </Stack>
                            <Typography variant="body2" color="text.secondary">
                                {translateExtensionLanguage(source.language)}
                            </Typography>
                            {showSourceTitle && (
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, wordBreak: 'break-word' }}>
                                    {source.sourceTitle}
                                </Typography>
                            )}
                        </Box>

                        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                            {source.lastChapter !== null && (
                                <Chip size="small" color="primary" label={`Latest ${source.lastChapter}`} />
                            )}
                            <Chip size="small" label={`${source.chaptersCount} chapters`} />
                            <Chip size="small" variant="outlined" label={`Score ${Math.round(source.qualityScore)}`} />
                            <Chip size="small" variant="outlined" label={`Match ${Math.round(source.matchScore)}`} />
                        </Stack>

                        <Typography variant="caption" color="text.secondary">
                            Updated: {formatTimestamp(source.lastUpdate, 'Unknown')}
                        </Typography>
                    </Stack>
                </ListCardContent>
            </CardActionArea>
        </Card>
    );
};

export const Work: React.FC = () => {
    const { workId } = useParams<{ workId: string }>();

    const [work, setWork] = useState<WorkType | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<unknown>(null);

    useEffect(() => {
        if (!workId) {
            return;
        }

        let active = true;

        setIsLoading(true);
        setError(null);

        Works.get(workId)
            .then((response) => {
                if (!active) {
                    return;
                }

                setWork(response);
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
    }, [workId]);

    const recommendedSource = useMemo(() => (work ? getRecommendedSource(work) : undefined), [work]);
    const aliases = useMemo(() => work?.aliases.map(({ alias }) => alias).slice(0, 8) ?? [], [work]);

    useAppTitleAndAction(
        work?.canonicalTitle ?? 'Work',
        recommendedSource ? (
            <Button color="inherit" component={Link} to={AppRoutes.manga.path(recommendedSource.mangaId)}>
                Open recommended
            </Button>
        ) : null,
        [work, recommendedSource],
    );

    if (isLoading) {
        return <LoadingPlaceholder />;
    }

    if (error || !work) {
        return <EmptyViewAbsoluteCentered message="Could not load work" messageExtra={getErrorMessage(error)} />;
    }

    return (
        <Stack spacing={2} sx={{ p: 2 }}>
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
                    <Stack spacing={1} sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography variant="h5" component="h1" sx={{ wordBreak: 'break-word' }}>
                            {work.canonicalTitle}
                        </Typography>
                        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                            <Chip size="small" label={`${work.sources.length} sources`} />
                            <Chip
                                size="small"
                                variant="outlined"
                                label={`Confidence ${Math.round(work.confidenceScore * 100)}%`}
                            />
                            {recommendedSource && <Chip size="small" color="success" label="Best source selected" />}
                        </Stack>
                        {!!aliases.length && (
                            <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                                Aliases: {aliases.join(' | ')}
                            </Typography>
                        )}
                    </Stack>
                </ListCardContent>
            </Card>

            <Box>
                <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
                    Available sources
                </Typography>
                <Stack spacing={1.5}>
                    {work.sources.map((source) => (
                        <SourceEntryCard key={source.id} source={source} workTitle={work.canonicalTitle} />
                    ))}
                </Stack>
            </Box>
        </Stack>
    );
};
