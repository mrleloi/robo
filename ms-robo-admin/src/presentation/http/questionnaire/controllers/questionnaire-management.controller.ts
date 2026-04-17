import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';

// Commands
import { CreateQuestionCommand } from '@core/application/questionnaire/commands/create-question/create-question.command';
import { UpdateQuestionCommand } from '@core/application/questionnaire/commands/update-question/update-question.command';
import { DeleteQuestionCommand } from '@core/application/questionnaire/commands/delete-question/delete-question.command';

// Queries
import { GetAllSubmissionsQuery } from '@core/application/questionnaire/queries/get-all-submissions/get-all-submissions.query';

// DTOs
import {
  CreateQuestionDto,
  UpdateQuestionDto,
  QuestionResponseDto,
  SubmissionResponseDto,
  QuerySubmissionsDto,
} from '../dto';

// Entities
import type { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';
import type { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';

@ApiTags('Questionnaires')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@ApiForbiddenResponse({ description: 'Forbidden - Admin access required' })
@UseGuards(PermissionGuard)
@RequirePermission('questionnaires:manage')
@Controller({
  version: '1',
})
export class QuestionnaireManagementController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @ApiOperation({
    summary: 'Get all submissions (Admin/Staff)',
    description: 'Retrieve all submissions for a questionnaire goal',
  })
  @ApiParam({
    name: 'questionGoal',
    example: 'RISK_PROFILE',
    description: 'The questionnaire goal',
  })
  @ApiOkResponse({
    type: () => [SubmissionResponseDto],
    description: 'List of all submissions',
  })
  @RequirePermission('questionnaires:read')
  @Get('questionnaires/:questionGoal/submissions')
  @HttpCode(HttpStatus.OK)
  async getAllSubmissions(
    @Param('questionGoal') questionGoal: string,
    @Query() query: QuerySubmissionsDto,
  ): Promise<SubmissionResponseDto[]> {
    const submissions: QuestionSubmissionEntity[] = await this.queryBus.execute(
      new GetAllSubmissionsQuery(questionGoal, {
        page: query.page ?? 1,
        limit: query.limit ?? 10,
      }),
    );

    return submissions.map((s) => SubmissionResponseDto.fromEntity(s));
  }

  @ApiOperation({
    summary: 'Create a new question',
    description: 'Create a new question for a questionnaire',
  })
  @ApiCreatedResponse({
    type: () => QuestionResponseDto,
    description: 'The created question',
  })
  @Post('questions')
  @HttpCode(HttpStatus.CREATED)
  async createQuestion(
    @Body() dto: CreateQuestionDto,
  ): Promise<QuestionResponseDto> {
    const question: QuestionEntity = await this.commandBus.execute(
      new CreateQuestionCommand(
        dto.companyId,
        dto.name,
        dto.displayName,
        dto.page,
        dto.sequence,
        dto.questionDetail,
        dto.answerType,
        dto.description,
        dto.questionNum,
        dto.answerOptions,
        dto.parentId,
      ),
    );

    return QuestionResponseDto.fromEntity(question);
  }

  @ApiOperation({
    summary: 'Update a question',
    description: 'Update an existing question',
  })
  @ApiParam({
    name: 'id',
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'The question ID',
  })
  @ApiOkResponse({
    type: () => QuestionResponseDto,
    description: 'The updated question',
  })
  @Patch('questions/:id')
  @HttpCode(HttpStatus.OK)
  async updateQuestion(
    @Param('id') id: string,
    @Body() dto: UpdateQuestionDto,
  ): Promise<QuestionResponseDto> {
    const question: QuestionEntity = await this.commandBus.execute(
      new UpdateQuestionCommand(
        id,
        dto.name,
        dto.displayName,
        dto.description,
        dto.page,
        dto.sequence,
        dto.questionNum,
        dto.questionDetail,
        dto.answerType,
        dto.answerOptions,
        dto.parentId,
      ),
    );

    return QuestionResponseDto.fromEntity(question);
  }

  @ApiOperation({
    summary: 'Delete a question',
    description: 'Soft delete a question',
  })
  @ApiParam({
    name: 'id',
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'The question ID',
  })
  @ApiNoContentResponse({ description: 'Question deleted successfully' })
  @Delete('questions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteQuestion(@Param('id') id: string): Promise<void> {
    await this.commandBus.execute(new DeleteQuestionCommand(id));
  }
}
