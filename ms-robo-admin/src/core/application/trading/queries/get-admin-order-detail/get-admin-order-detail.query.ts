/**
 * Query for getting a single order by ID (admin view — no user scoping)
 */
export class GetAdminOrderDetailQuery {
  constructor(public readonly orderId: string) {}
}
