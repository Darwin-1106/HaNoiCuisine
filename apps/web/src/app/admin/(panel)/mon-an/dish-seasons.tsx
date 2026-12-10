// Dish season links: switch a season on (PUT with best months) or off (DELETE), and edit the months of linked seasons
'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { adminButton } from '@/components/admin/button';
import { TextField, Toggle } from '@/components/admin/fields';
import { toNullable } from '@/components/admin/form-utils';
import { FormCard } from '@/components/admin/layout-blocks';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import type { AdminDishSeasonLink, AdminDishSeasonResponse, AdminSeasonListItem } from '@/lib/api/admin-types';
import { DISH_LIMITS, validateBestMonths } from './dish-validation';

export type DishSeasonsProps = {
    dishId: number;
    seasons: AdminSeasonListItem[];
    links: AdminDishSeasonLink[];
};

const MONTHS_MESSAGES = { bestMonths: `Tháng ngon nhất tối đa ${DISH_LIMITS.bestMonths} ký tự.` };

function SeasonRow({
    dishId,
    season,
    link,
}: {
    dishId: number;
    season: AdminSeasonListItem;
    link: AdminDishSeasonLink | undefined;
}) {
    const [linked, setLinked] = useState(Boolean(link));
    const [months, setMonths] = useState(link?.bestMonths ?? '');
    const [savedMonths, setSavedMonths] = useState<string | null>(link?.bestMonths ?? null);
    const [clientError, setClientError] = useState<string | undefined>();
    const [status, setStatus] = useState('');
    const mutation = useAdminMutation({ fieldMessages: MONTHS_MESSAGES });
    const path = `/admin/dishes/${dishId}/seasons/${season.id}`;
    const dirty = linked && toNullable(months) !== savedMonths;

    const saveMonths = async () => {
        const error = validateBestMonths(months);
        setClientError(error);
        setStatus('');
        if (error) {
            return false;
        }
        const result = await mutation.run<AdminDishSeasonResponse>(path, 'PUT', { bestMonths: toNullable(months) });
        if (result.ok) {
            setLinked(true);
            setSavedMonths(result.data.dishSeason.bestMonths);
            setMonths(result.data.dishSeason.bestMonths ?? '');
        }
        return result.ok;
    };

    const onToggle = async (next: boolean) => {
        if (next) {
            if (await saveMonths()) {
                setStatus(`Đã bật mùa ${season.name}.`);
            }
            return;
        }
        setClientError(undefined);
        setStatus('');
        const result = await mutation.run(path, 'DELETE');
        if (result.ok) {
            setLinked(false);
            setSavedMonths(null);
            setStatus(`Đã tắt mùa ${season.name}.`);
        }
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (await saveMonths()) {
            setStatus(`Đã lưu tháng cho mùa ${season.name}.`);
        }
    };

    const error = clientError ?? mutation.fieldErrors.bestMonths ?? mutation.error ?? undefined;

    return (
        <li
            className={`flex flex-col gap-3 rounded-xl border border-line px-4 py-3 ${linked ? 'bg-accent-subtle' : ''}`.trim()}
        >
            <form
                noValidate
                onSubmit={onSubmit}
                aria-label={`Mùa ${season.name}`}
                className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4"
            >
                <Toggle
                    label={season.name}
                    checked={linked}
                    pending={mutation.pending}
                    onChange={onToggle}
                    className="min-h-11 sm:w-32 sm:shrink-0"
                />
                <TextField
                    label={`Tháng ngon nhất mùa ${season.name}`}
                    hideLabel
                    name="bestMonths"
                    size="sm"
                    maxLength={DISH_LIMITS.bestMonths}
                    placeholder="Tháng ngon nhất (tuỳ chọn), ví dụ Tháng 9 – 11"
                    autoComplete="off"
                    value={months}
                    disabled={!linked}
                    onChange={(event) => {
                        setMonths(event.target.value);
                        setClientError(undefined);
                        setStatus('');
                    }}
                    error={error}
                    className="min-w-0 flex-1"
                />
                {linked ? (
                    <button
                        type="submit"
                        disabled={!dirty || mutation.pending}
                        className={adminButton('secondary', 'md', 'shrink-0')}
                    >
                        Lưu tháng
                    </button>
                ) : null}
            </form>
            <p role="status" className="text-xs/4 font-medium text-ink-success empty:sr-only">
                {status}
            </p>
        </li>
    );
}

export function DishSeasons({ dishId, seasons, links }: DishSeasonsProps) {
    return (
        <FormCard title="Mùa ngon nhất" description="Bật mùa phù hợp và ghi tháng ăn ngon nhất (tuỳ chọn). Lưu ngay.">
            {seasons.length === 0 ? (
                <p className="text-sm/[22px] text-ink-muted">
                    Chưa có mùa nào.{' '}
                    <Link href="/admin/mua" className="font-semibold text-ink-brand underline">
                        Thêm mùa
                    </Link>
                </p>
            ) : (
                <ul className="flex flex-col gap-3">
                    {seasons.map((season) => (
                        <SeasonRow
                            key={season.id}
                            dishId={dishId}
                            season={season}
                            link={links.find((item) => item.season.id === season.id)}
                        />
                    ))}
                </ul>
            )}
        </FormCard>
    );
}
