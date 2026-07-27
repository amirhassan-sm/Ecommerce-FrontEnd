"use client";

import { useQuery } from "@tanstack/react-query";
import { categoryService } from "@/services/category.service";

export interface CategoryOption {
  value: number;
  label: string;
  depth: 1 | 2 | 3;
}

export interface CategoryOptionsResult {
  /** Top-level categories (for filters / menus). */
  level1: CategoryOption[];
  /** Leaf categories only — products must be assigned to level 3. */
  level3: CategoryOption[];
}

/**
 * Loads the category tree.
 * Products can only be bound to level-3 categories.
 */
export function useCategoryOptions() {
  return useQuery({
    queryKey: ["admin-category-options"],
    queryFn: async (): Promise<CategoryOptionsResult> => {
      const level1: CategoryOption[] = [];
      const level3: CategoryOption[] = [];

      const level1Res = await categoryService.getLevel1();
      const level1List = level1Res.Item ?? [];

      for (const l1 of level1List) {
        level1.push({
          value: l1.CategoryId,
          label: l1.CategoryName,
          depth: 1,
        });

        const level2Res = await categoryService.getChildren(l1.CategoryId, 200);
        const level2List = level2Res.ListItems ?? [];

        for (const l2 of level2List) {
          const level3Res = await categoryService.getChildren(l2.CategoryID, 200);
          const level3List = level3Res.ListItems ?? [];

          for (const l3 of level3List) {
            level3.push({
              value: l3.CategoryID,
              label: `${l1.CategoryName} / ${l2.CategoryName} / ${l3.CategoryName}`,
              depth: 3,
            });
          }
        }
      }

      return { level1, level3 };
    },
    staleTime: 5 * 60_000,
  });
}
