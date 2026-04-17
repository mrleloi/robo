/**
 * Query for getting a single order by ID
 */
export class GetOrderByIdQuery {
  constructor(
    public readonly orderId: string,
    public readonly userId: string,
  ) {}
}
