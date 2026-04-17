/**
 * Port interface for generating sequential, readable IDs.
 * Following Clean Architecture - application layer defines the contract,
 * infrastructure provides the implementation.
 */
export interface IdGeneratorPort {
  /**
   * Generate a new sequential ID for a given entity type.
   * @param entityType - The type identifier (e.g., 'User', 'Account')
   * @returns Promise resolving to the generated ID (e.g., 'ACC-00000001')
   */
  generate(entityType: string): Promise<string>;

  /**
   * Generate multiple IDs in a single transaction (batch creation).
   * @param entityType - The type identifier
   * @param count - Number of IDs to generate
   * @returns Promise resolving to array of generated IDs
   */
  generateBatch(entityType: string, count: number): Promise<string[]>;
}
