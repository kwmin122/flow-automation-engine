import { createApp } from './server/app';

const PORT = process.env.PORT || 3000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`Flow Engine running at http://localhost:${PORT}`);
  console.log('Endpoints:');
  console.log('  POST   /flows              — 워크플로우 생성');
  console.log('  GET    /flows              — 워크플로우 목록');
  console.log('  GET    /flows/:id          — 워크플로우 상세');
  console.log('  DELETE /flows/:id          — 워크플로우 삭제');
  console.log('  POST   /flows/:id/execute  — 수동 실행');
  console.log('  GET    /executions         — 실행 목록');
  console.log('  GET    /executions/:id     — 실행 상세');
  console.log('  POST   /webhooks/:id       — 웹훅 트리거');
  console.log('  POST   /schedules          — 스케줄 생성');
  console.log('  GET    /schedules          — 스케줄 목록');
  console.log('  DELETE /schedules/:id      — 스케줄 삭제');
  console.log('  GET    /health             — 헬스 체크');
});
