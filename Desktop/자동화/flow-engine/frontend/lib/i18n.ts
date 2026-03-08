'use client';
import { create } from 'zustand';

type Lang = 'ko' | 'en';

interface I18nState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
}

const translations: Record<string, Record<Lang, string>> = {
  // TopNav
  'nav.dashboard': { ko: '대시보드', en: 'Dashboard' },
  'nav.workflows': { ko: '워크플로우', en: 'Workflows' },
  'nav.executions': { ko: '실행 기록', en: 'Executions' },
  'nav.schedules': { ko: '스케줄', en: 'Schedules' },
  'nav.search': { ko: '워크플로우 검색...', en: 'Search workflows...' },

  // Dashboard
  'dash.title': { ko: '대시보드', en: 'Dashboard' },
  'dash.subtitle': { ko: '워크플로우와 실행 현황을 한눈에 확인하세요', en: 'Monitor your workflows and executions' },
  'dash.newWorkflow': { ko: '+ 새 워크플로우', en: '+ New Workflow' },
  'dash.totalWorkflows': { ko: '전체 워크플로우', en: 'Total Workflows' },
  'dash.activeExec': { ko: '실행 중', en: 'Active Executions' },
  'dash.successRate': { ko: '성공률', en: 'Success Rate' },
  'dash.schedules': { ko: '스케줄', en: 'Schedules' },
  'dash.recentWorkflows': { ko: '최근 워크플로우', en: 'Recent Workflows' },
  'dash.recentExec': { ko: '최근 실행', en: 'Recent Executions' },
  'dash.viewAll': { ko: '전체 보기 →', en: 'View all →' },
  'dash.noWorkflows': { ko: '아직 워크플로우가 없습니다', en: 'No workflows yet' },
  'dash.noExec': { ko: '아직 실행 기록이 없습니다', en: 'No executions yet' },
  'dash.runningNow': { ko: '개 실행 중', en: ' running now' },

  // Table headers
  'table.workflow': { ko: '워크플로우', en: 'Workflow' },
  'table.status': { ko: '상태', en: 'Status' },
  'table.duration': { ko: '소요시간', en: 'Duration' },
  'table.time': { ko: '시간', en: 'Time' },
  'table.trigger': { ko: '트리거', en: 'Trigger' },
  'table.actions': { ko: '작업', en: 'Actions' },
  'table.cron': { ko: 'Cron 표현식', en: 'Cron Expression' },
  'table.enabled': { ko: '활성', en: 'Enabled' },
  'table.lastRun': { ko: '마지막 실행', en: 'Last Run' },
  'table.nextRun': { ko: '다음 실행', en: 'Next Run' },

  // Workflows
  'wf.title': { ko: '워크플로우', en: 'Workflows' },
  'wf.subtitle': { ko: '자동화 워크플로우를 관리하세요', en: 'Manage your automation workflows' },
  'wf.allTriggers': { ko: '모든 트리거', en: 'All Triggers' },
  'wf.noWorkflows': { ko: '조건에 맞는 워크플로우가 없습니다', en: 'No workflows found' },
  'wf.confirmDelete': { ko: '이 워크플로우를 삭제하시겠습니까?', en: 'Delete this workflow?' },
  'wf.deleted': { ko: '워크플로우가 삭제되었습니다', en: 'Workflow deleted' },
  'wf.started': { ko: '실행이 시작되었습니다', en: 'Execution started' },

  // Executions
  'exec.title': { ko: '실행 기록', en: 'Executions' },
  'exec.subtitle': { ko: '워크플로우 실행 내역을 확인하세요', en: 'View workflow execution history' },
  'exec.autoRefresh': { ko: '자동 새로고침', en: 'Auto-refresh' },
  'exec.all': { ko: '전체', en: 'All' },
  'exec.detail': { ko: '실행 상세', en: 'Execution' },
  'exec.viewWorkflow': { ko: '워크플로우 보기', en: 'View Workflow' },
  'exec.rerun': { ko: '다시 실행', en: 'Re-run' },
  'exec.timeline': { ko: '노드 타임라인', en: 'Node Timeline' },
  'exec.triggerData': { ko: '트리거 데이터', en: 'Trigger Data' },
  'exec.variables': { ko: '변수', en: 'Variables' },
  'exec.error': { ko: '에러 발생 노드', en: 'Error at node' },
  'exec.flowId': { ko: 'Flow ID', en: 'Flow ID' },
  'exec.started': { ko: '시작 시간', en: 'Started' },
  'exec.completed': { ko: '완료 시간', en: 'Completed' },
  'exec.notFound': { ko: '실행 기록을 찾을 수 없습니다', en: 'Execution not found' },

  // Schedules
  'sched.title': { ko: '스케줄', en: 'Schedules' },
  'sched.subtitle': { ko: '예약 실행을 관리하세요', en: 'Manage scheduled executions' },
  'sched.create': { ko: '+ 새 스케줄', en: '+ New Schedule' },
  'sched.noSchedules': { ko: '아직 스케줄이 없습니다', en: 'No schedules yet' },
  'sched.confirmDelete': { ko: '이 스케줄을 삭제하시겠습니까?', en: 'Delete this schedule?' },
  'sched.createTitle': { ko: '새 스케줄 만들기', en: 'Create Schedule' },
  'sched.selectWorkflow': { ko: '워크플로우 선택', en: 'Select Workflow' },
  'sched.cronExpr': { ko: 'Cron 표현식', en: 'Cron Expression' },

  // Editor
  'editor.save': { ko: '저장', en: 'Save Draft' },
  'editor.run': { ko: '실행', en: 'Run' },
  'editor.saved': { ko: '저장되었습니다', en: 'Workflow saved' },
  'editor.saveFailed': { ko: '저장 실패', en: 'Save failed' },
  'editor.runStarted': { ko: '실행이 시작되었습니다', en: 'Execution started' },
  'editor.runFailed': { ko: '실행 실패', en: 'Run failed' },
  'editor.unsaved': { ko: '저장하지 않은 변경사항이 있습니다. 나가시겠습니까?', en: 'You have unsaved changes. Leave anyway?' },

  // Properties Panel
  'prop.title': { ko: '속성', en: 'Properties' },
  'prop.nodeName': { ko: '노드 이름', en: 'Node Name' },
  'prop.nodeId': { ko: '노드 ID', en: 'Node ID' },
  'prop.copy': { ko: '복사', en: 'Copy' },
  'prop.triggerType': { ko: '트리거 유형', en: 'Trigger Type' },
  'prop.taskType': { ko: '작업 유형', en: 'Task Type' },
  'prop.controlType': { ko: '제어 유형', en: 'Control Type' },
  'prop.timeout': { ko: '타임아웃', en: 'Timeout' },
  'prop.onError': { ko: '에러 시 이동 (노드 ID)', en: 'On Error (node ID)' },
  'prop.enableRetry': { ko: '재시도 활성화', en: 'Enable Retry' },
  'prop.maxRetries': { ko: '최대 재시도', en: 'Max Retries' },
  'prop.delay': { ko: '지연 (ms)', en: 'Delay (ms)' },
  'prop.delete': { ko: '노드 삭제', en: 'Delete Node' },

  // Node Palette
  'palette.title': { ko: '노드 팔레트', en: 'Node Palette' },
  'palette.search': { ko: '노드 검색...', en: 'Search nodes...' },
  'palette.triggers': { ko: '트리거', en: 'Triggers' },
  'palette.tasks': { ko: '작업', en: 'Tasks' },
  'palette.controls': { ko: '제어', en: 'Controls' },

  // Guide
  'guide.title': { ko: '사용 가이드', en: 'User Guide' },
  'guide.close': { ko: '닫기', en: 'Close' },

  // Common
  'common.loading': { ko: '로딩 중...', en: 'Loading...' },
  'common.cancel': { ko: '취소', en: 'Cancel' },
  'common.confirm': { ko: '확인', en: 'Confirm' },
  'common.create': { ko: '생성', en: 'Create' },
  'common.delete': { ko: '삭제', en: 'Delete' },
  'common.run': { ko: '실행', en: 'Run' },
};

export const useI18n = create<I18nState>((set, get) => ({
  lang: 'ko',
  setLang: (lang) => set({ lang }),
  t: (key: string) => {
    const { lang } = get();
    return translations[key]?.[lang] || key;
  },
}));
