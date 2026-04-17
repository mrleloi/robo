import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Request,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

// Commands
import { SubmitQuestionnaireCommand } from '@core/application/questionnaire/commands/submit-questionnaire/submit-questionnaire.command';
import { SubmitQuestionnaireResult } from '@core/application/questionnaire/commands/submit-questionnaire/submit-questionnaire.result';

// Queries
import { GetQuestionsQuery } from '@core/application/questionnaire/queries/get-questions/get-questions.query';
import { GetSubmissionsQuery } from '@core/application/questionnaire/queries/get-submissions/get-submissions.query';
import { GetSubmissionByIdQuery } from '@core/application/questionnaire/queries/get-submission-by-id/get-submission-by-id.query';

// DTOs
import {
  SubmitQuestionnaireDto,
  QuerySubmissionsDto,
  QuestionResponseDto,
  SubmissionResponseDto,
} from '../dto';

// Entities
import type { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';
import type { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';

@ApiTags('Questionnaires')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@Controller({
  path: 'questionnaires',
  version: '1',
})
export class QuestionnaireController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @ApiOperation({
    summary: 'Get questions for a questionnaire',
    description: 'Retrieve all questions for a specific questionnaire goal',
  })
  @ApiParam({
    name: 'questionGoal',
    example: 'RISK_PROFILE',
    description: 'The questionnaire goal (e.g., RISK_PROFILE, KYC)',
  })
  @ApiOkResponse({
    type: () => [QuestionResponseDto],
    description: 'List of questions',
  })
  @Get(':questionGoal/questions')
  @HttpCode(HttpStatus.OK)
  async getQuestions(
    @Param('questionGoal') questionGoal: string,
  ): Promise<QuestionResponseDto[]> {
    const questions: QuestionEntity[] = await this.queryBus.execute(
      new GetQuestionsQuery(questionGoal),
    );

    return questions.map((q) => QuestionResponseDto.fromEntity(q));
  }

  @ApiOperation({
    summary: 'Submit questionnaire answers',
    description:
      'Submit answers for a questionnaire. Maximum 3 submissions per user.',
  })
  @ApiParam({
    name: 'questionGoal',
    example: 'RISK_PROFILE',
    description: 'The questionnaire goal',
  })
  @ApiCreatedResponse({
    type: () => SubmissionResponseDto,
    description: 'The created submission with risk profile',
  })
  @Post(':questionGoal/submissions')
  @HttpCode(HttpStatus.CREATED)
  async submitQuestionnaire(
    @Param('questionGoal') questionGoal: string,
    @Body() dto: SubmitQuestionnaireDto,
    @Request() req: any,
  ): Promise<SubmissionResponseDto> {
    const userId = req.user.id;

    const result: SubmitQuestionnaireResult = await this.commandBus.execute(
      new SubmitQuestionnaireCommand(
        userId,
        questionGoal,
        dto.answers.map((a) => ({
          questionId: a.questionId,
          answer: a.answer,
        })),
        dto.goalSetup,
      ),
    );

    return SubmissionResponseDto.fromEntity(
      result.submission,
      result.riskProfile,
      result.portfolio,
    );
  }

  @ApiOperation({
    summary: 'Get user submissions',
    description: 'Retrieve all submissions for the authenticated user',
  })
  @ApiParam({
    name: 'questionGoal',
    example: 'RISK_PROFILE',
    description: 'The questionnaire goal',
  })
  @ApiOkResponse({
    type: () => [SubmissionResponseDto],
    description: 'List of submissions',
  })
  @Get(':questionGoal/submissions')
  @HttpCode(HttpStatus.OK)
  async getSubmissions(
    @Param('questionGoal') questionGoal: string,
    @Query() query: QuerySubmissionsDto,
    @Request() req: any,
  ): Promise<SubmissionResponseDto[]> {
    const userId = query.userId ?? req.user.id;

    const submissions: QuestionSubmissionEntity[] = await this.queryBus.execute(
      new GetSubmissionsQuery(userId, questionGoal, {
        page: query.page ?? 1,
        limit: query.limit ?? 10,
      }),
    );

    return submissions.map((s) => SubmissionResponseDto.fromEntity(s));
  }

  @ApiOperation({
    summary: 'Get submission by ID',
    description:
      'Retrieve a specific submission. Owners can view their own, staff can view any.',
  })
  @ApiParam({
    name: 'questionGoal',
    example: 'RISK_PROFILE',
    description: 'The questionnaire goal',
  })
  @ApiParam({
    name: 'id',
    example: 'SUB-00000001',
    description: 'The submission ID',
  })
  @ApiOkResponse({
    type: () => SubmissionResponseDto,
    description: 'The submission details',
  })
  @Get(':questionGoal/submissions/:id')
  @HttpCode(HttpStatus.OK)
  async getSubmissionById(
    @Param('questionGoal') _questionGoal: string,
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<SubmissionResponseDto> {
    const userId = req.user.id;
    const userRoleId = req.user.roleId;

    const submission: QuestionSubmissionEntity = await this.queryBus.execute(
      new GetSubmissionByIdQuery(id, userId, userRoleId),
    );

    return SubmissionResponseDto.fromEntity(submission);
  }
}
