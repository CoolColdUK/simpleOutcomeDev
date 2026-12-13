export interface DbFpFilter {
  readonly id: string;
  readonly podId: string;
  readonly categoryId: string;
  readonly rule: string;
  readonly sortOrder: number;
}

export function mapDbFpFilter(row: {
  readonly id: string;
  readonly pod_id: string;
  readonly category_id: string;
  readonly rule: string;
  readonly sort_order: number;
}): DbFpFilter {
  return {
    id: row.id,
    podId: row.pod_id,
    categoryId: row.category_id,
    rule: row.rule,
    sortOrder: row.sort_order,
  };
}
