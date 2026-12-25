import React from 'react';
import {
  AnyQuestion,
  DefinitionSpellingQuestion,
  FormFillQuestion,
  MatchingQuestion,
  McqQuestion,
  OpenClozeQuestion,
  QuestionRendererProps,
  SpeakingCardQuestion,
  WritingQuestion,
} from '../../types';
import { DefinitionSpellingQuestionView } from './DefinitionSpellingQuestion';
import { McqQuestionView } from './McqQuestionView';
import { TrueFalseWhoQuestionView } from './TrueFalseWhoQuestionView';
import { OpenClozeQuestionView } from './OpenClozeQuestionView';
import { MatchingQuestionView } from './MatchingQuestionView';
import { FormFillQuestionView } from './FormFillQuestionView';
import { ListeningPictureMcqView } from './ListeningPictureMcqView';
import { SpeakingCardView } from './SpeakingCardView';
import { WritingQuestionView } from './WritingQuestionView';

interface DynamicQuestionRendererProps extends QuestionRendererProps<AnyQuestion> {
  isBookmarked?: boolean;
  onToggleBookmark?: (id: string) => void;
  onNext?: () => void;
}

/**
 * Bộ điều phối render câu hỏi chung theo `question.type`.
 */
export const QuestionRenderer: React.FC<DynamicQuestionRendererProps> = ({
  question,
  onAnswer,
  disabled,
  showExplanation,
  savedAttempt,
  usedOptionIds,
  isBookmarked,
  onToggleBookmark,
  onNext,
}) => {
  switch (question.type) {
    case 'definition_spelling':
      return (
        <DefinitionSpellingQuestionView
          question={question as DefinitionSpellingQuestion}
          onAnswer={onAnswer}
          disabled={disabled}
          showExplanation={showExplanation}
          savedAttempt={savedAttempt}
          isBookmarked={isBookmarked}
          onToggleBookmark={onToggleBookmark}
          onNext={onNext}
        />
      );

    case 'mcq_gap':
    case 'mcq_response':
    case 'listening_mcq':
      return (
        <McqQuestionView
          question={question as McqQuestion}
          onAnswer={onAnswer}
          disabled={disabled}
          showExplanation={showExplanation}
          savedAttempt={savedAttempt}
        />
      );

    case 'listening_picture_mcq':
      return (
        <ListeningPictureMcqView
          question={question as McqQuestion}
          onAnswer={onAnswer}
          disabled={disabled}
          showExplanation={showExplanation}
          savedAttempt={savedAttempt}
        />
      );

    case 'matching':
    case 'dialogue_match':
    case 'listening_matching':
      return (
        <MatchingQuestionView
          question={question as MatchingQuestion}
          onAnswer={onAnswer}
          disabled={disabled}
          showExplanation={showExplanation}
          savedAttempt={savedAttempt}
          usedOptionIds={usedOptionIds}
        />
      );

    case 'true_false_ns':
    case 'who_mcq':
      return (
        <TrueFalseWhoQuestionView
          question={question as McqQuestion}
          onAnswer={onAnswer}
          disabled={disabled}
          showExplanation={showExplanation}
          savedAttempt={savedAttempt}
        />
      );

    case 'open_cloze':
      return (
        <OpenClozeQuestionView
          question={question as OpenClozeQuestion}
          onAnswer={onAnswer}
          disabled={disabled}
          showExplanation={showExplanation}
          savedAttempt={savedAttempt}
        />
      );

    case 'form_fill':
    case 'listening_gap_fill':
      return (
        <FormFillQuestionView
          question={question as FormFillQuestion}
          onAnswer={onAnswer}
          disabled={disabled}
          showExplanation={showExplanation}
          savedAttempt={savedAttempt}
        />
      );

    case 'speaking_card':
      return (
        <SpeakingCardView
          question={question as SpeakingCardQuestion}
          onAnswer={onAnswer}
          disabled={disabled}
          showExplanation={showExplanation}
          savedAttempt={savedAttempt}
        />
      );

    case 'writing':
      return (
        <WritingQuestionView
          question={question as WritingQuestion}
          onAnswer={onAnswer}
          disabled={disabled}
          showExplanation={showExplanation}
          savedAttempt={savedAttempt}
        />
      );

    default:
      return (
        <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400">
          Dạng câu hỏi <code>{(question as { type?: string }).type}</code> chưa được hỗ trợ.
        </div>
      );
  }
};
