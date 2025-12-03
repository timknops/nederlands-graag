import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
    index('routes/home.tsx'),
    // route('lesson_overview', 'routes/lesson_overview.tsx')
    route('lessons/:lesson_id/lesson_overview', 'lesson_overview/LessonOverview.tsx')
] satisfies RouteConfig;
