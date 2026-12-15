export type ResearchStageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type ResearchStageKey =
  | 'article_submission'
  | 'first_evaluation'
  | 'second_evaluation'
  | 'third_evaluation'
  | 'scientific_meeting'
  | 'article_publication'
  | 'completion';

export type StageStatus =
  | 'submitted'
  | 'in_review'
  | 'revision_requested'
  | 'approved'
  | 'rejected'
  | 'scheduled'
  | 'published'
  | 'completed';

export type EvaluationDecision = 'approve' | 'minor_revision' | 'major_revision' | 'reject';

export interface ResearchProject {
  id: string;
  centerId: string;
  centerTitle?: string;
  fiscalYear: string;
  title: string;
  description: string;
  supervisorUserId: string | null;
  supervisorName?: string | null;
  status: 'active' | 'closed' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionAssignment {
  id: string;
  submissionId: string;
  reviewerUserId: string;
  reviewerName?: string;
  evaluationRound: 1 | 2 | 3;
  assignedBy: string;
  status: 'pending' | 'completed' | 'declined';
  assignedAt: string;
}

export interface SubmissionEvaluation {
  id: string;
  submissionId: string;
  assignmentId: string;
  reviewerUserId?: string;
  reviewerName?: string;
  round: 1 | 2 | 3;
  score: number;
  decision: EvaluationDecision;
  confidentialComments?: string; // Stripped by server for researchers
  authorFeedback: string;
  attachmentMediaId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionStageHistory {
  id: string;
  submissionId: string;
  stage: ResearchStageNumber;
  stageKey: ResearchStageKey;
  status: StageStatus;
  actorUserId: string;
  actorName?: string;
  comments: string;
  decision: string | null;
  documentMediaId: string | null;
  createdAt: string;
}

export interface ScientificMeeting {
  id: string;
  submissionId: string;
  scheduledAt: string;
  locationOrLink: string;
  agenda: string;
  minutesSummary: string;
  decision: string;
  createdBy: string;
  createdAt: string;
}

export interface ResearchSubmission {
  id: string;
  projectId: string;
  projectTitle?: string;
  centerId: string;
  centerTitle?: string;
  authorUserId: string;
  authorName?: string;
  supervisorUserId: string | null;
  supervisorName?: string | null;
  title: string;
  abstract: string;
  keywords: string[];
  currentStage: ResearchStageNumber;
  stageKey: ResearchStageKey;
  stageStatus: StageStatus;
  manuscriptMediaId: string | null;
  manuscriptFileName?: string | null;
  createdAt: string;
  updatedAt: string;
  assignments?: SubmissionAssignment[];
  evaluations?: SubmissionEvaluation[];
  history?: SubmissionStageHistory[];
  meetings?: ScientificMeeting[];
}

export interface NotificationItem {
  id: string;
  userId: string;
  eventType: string;
  title: string;
  message: string;
  targetType: string | null;
  targetId: string | null;
  isRead: boolean;
  createdAt: string;
}
