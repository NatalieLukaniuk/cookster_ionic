import { describe, expect, it } from 'vitest';

import { Role } from 'src/app/models/auth.models';
import { RecipySorting, RecipySortingDirection } from 'src/app/models/filters.models';
import { DishType, Recipy } from 'src/app/models/recipies.models';
import {
  createIngredient,
  createRecipy,
  makeCalendarRecipy,
  makeFilters,
} from 'src/testing/mocks';
import { applyFilters } from './filter-helper.utils';

function apply(
  recipies: Recipy[],
  filterOverrides: Parameters<typeof makeFilters>[0] = {},
  plannedRecipies: ReturnType<typeof makeCalendarRecipy>[] = [],
) {
  return applyFilters(
    recipies,
    makeFilters(filterOverrides),
    Role.User,
    'user@example.com',
    [
      { name: 'favorites', recipies: ['soup', 'cake'] },
      { name: 'weeknight', recipies: ['salad'] },
    ],
    plannedRecipies,
  );
}

describe('applyFilters matching', () => {
  const soup = createRecipy({
    id: 'soup',
    name: 'Tomato Soup',
    author: 'user@example.com',
    ingrediends: [createIngredient({ product: 'tomato' }), createIngredient({ product: 'salt' })],
    type: [DishType['перші страви'], DishType['вегетаріанські страви']],
  });
  const salad = createRecipy({
    id: 'salad',
    name: 'Garden Salad',
    ingrediends: [createIngredient({ product: 'tomato' }), createIngredient({ product: 'lettuce' })],
    type: [DishType.салати],
  });
  const cake = createRecipy({
    id: 'cake',
    name: 'Chocolate Cake',
    ingrediends: [createIngredient({ product: 'cocoa' }), createIngredient({ product: 'flour' })],
    type: [DishType.десерти],
  });
  const recipies = [soup, salad, cake];

  it('matches search words in titles case-insensitively', () => {
    expect(apply(recipies, { search: 'tOmAtO' }).map(({ id }) => id)).toEqual(['soup']);
    expect(apply(recipies, { search: 'missing' })).toEqual([]);
  });

  it('requires all included ingredients and excludes any excluded ingredient', () => {
    expect(apply(recipies, { ingredientsToInclude: ['tomato', 'salt'] }).map(({ id }) => id)).toEqual(['soup']);
    expect(apply(recipies, { ingredientsToExclude: ['tomato'] }).map(({ id }) => id)).toEqual(['cake']);
    expect(
      apply(recipies, {
        ingredientsToInclude: ['tomato'],
        ingredientsToExclude: ['salt'],
      }).map(({ id }) => id),
    ).toEqual(['salad']);
  });

  it('matches any included tag and removes any excluded tag', () => {
    expect(
      apply(recipies, {
        tagsToShow: [DishType['перші страви'], DishType.салати],
      }).map(({ id }) => id),
    ).toEqual(['soup', 'salad']);
    expect(
      apply(recipies, {
        tagsToShow: [DishType['перші страви'], DishType['вегетаріанські страви'], DishType.салати],
        tagsToExclude: [DishType['вегетаріанські страви']],
      }).map(({ id }) => id),
    ).toEqual(['salad']);
  });

  it('unions selected collections and combines collection, include, exclude, and search filters', () => {
    expect(
      apply(recipies, { collectionsToInclude: ['favorites', 'weeknight'] }).map(({ id }) => id),
    ).toEqual(['soup', 'salad', 'cake']);
    expect(
      apply(recipies, {
        collectionsToInclude: ['favorites'],
        ingredientsToInclude: ['tomato'],
        ingredientsToExclude: ['salt'],
        tagsToShow: [DishType.салати],
        search: 'garden',
      }).map(({ id }) => id),
    ).toEqual([]);
  });

  it('keeps approved visibility and excluded-id behavior unchanged', () => {
    const unapprovedOwn = createRecipy({ id: 'own', author: 'user@example.com', notApproved: true });
    const unapprovedOther = createRecipy({ id: 'other', author: 'other@example.com', notApproved: true });
    const approved = createRecipy({ id: 'approved' });

    const result = applyFilters(
      [unapprovedOwn, unapprovedOther, approved],
      makeFilters(),
      Role.User,
      'user@example.com',
      [],
      [],
      ['approved'],
    );

    expect(result.map(({ id }) => id)).toEqual(['own']);
  });
});

describe('applyFilters preparation and sorting', () => {
  const quick = createRecipy({
    id: 'quick',
    steps: [{ description: 'Quick', timeActive: 5, timePassive: 5 }],
  });
  const slow = createRecipy({
    id: 'slow',
    steps: [{ description: 'Slow', timeActive: 10, timePassive: 30 }],
  });
  const missing = createRecipy({
    id: 'missing',
    steps: [{ description: 'Missing', timeActive: undefined as number, timePassive: undefined as number }],
  });

  it('uses inclusive preparation-time limits and excludes missing preparation values', () => {
    expect(apply([quick, slow, missing], { maxPrepTime: 10 }).map(({ id }) => id)).toEqual(['quick']);
    expect(apply([quick, slow, missing], { maxPrepTime: 40 }).map(({ id }) => id)).toEqual(['quick', 'slow']);
  });

  it.each([
    [RecipySorting.ByTotalPreparationTime, RecipySortingDirection.SmallToBig, ['quick', 'slow']],
    [RecipySorting.ByTotalPreparationTime, RecipySortingDirection.BigToSmall, ['slow', 'quick']],
    [RecipySorting.ByActivePreparationTime, RecipySortingDirection.SmallToBig, ['quick', 'slow']],
    [RecipySorting.ByActivePreparationTime, RecipySortingDirection.BigToSmall, ['slow', 'quick']],
  ] as const)(
    'sorts %s in the %s direction',
    (sorting, sortingDirection, expected) => {
      expect(apply([slow, quick], { sorting, sortingDirection }).map(({ id }) => id)).toEqual(expected);
    },
  );

  it('preserves source order for default sorting even when direction is descending', () => {
    expect(
      apply([slow, quick], {
        sorting: RecipySorting.Default,
        sortingDirection: RecipySortingDirection.BigToSmall,
      }).map(({ id }) => id),
    ).toEqual(['slow', 'quick']);
  });

  it('sorts known last-prepared dates after recipes with null dates', () => {
    const older = createRecipy({ id: 'older' });
    const newer = createRecipy({ id: 'newer' });
    const never = createRecipy({ id: 'never' });
    const result = apply(
      [newer, never, older],
      { sorting: RecipySorting.ByLastPrepared },
      [
        makeCalendarRecipy({ recipyId: 'newer', endTime: new Date(2026, 0, 20) }),
        makeCalendarRecipy({ recipyId: 'older', endTime: new Date(2026, 0, 10) }),
      ],
    );

    expect(result.map(({ id }) => id)).toEqual(['never', 'older', 'newer']);
    expect(result[0].lastPrepared).toBeNull();
    expect(result[1].lastPrepared).toEqual(new Date(2026, 0, 10));
  });

  it('does not mutate recipe or planned-recipe arrays while filtering and sorting', () => {
    const recipies = [createRecipy({ id: 'slow', steps: slow.steps }), createRecipy({ id: 'quick', steps: quick.steps })];
    const planned = [makeCalendarRecipy({ recipyId: 'slow', endTime: new Date(2026, 0, 10) })];
    const recipiesBefore = structuredClone(recipies);
    const plannedBefore = structuredClone(planned);

    apply(recipies, { sorting: RecipySorting.ByTotalPreparationTime }, planned);

    expect(recipies).toEqual(recipiesBefore);
    expect(planned).toEqual(plannedBefore);
  });
});
