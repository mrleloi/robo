export class CopyTemplateCommand {
  constructor(
    public readonly sourceId: string,
    public readonly name: string,
    public readonly description?: string,
  ) {}
}
