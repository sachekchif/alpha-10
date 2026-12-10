'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FolderTree,
  FileText,
  BookMarked,
  HelpCircle,
  Video,
  ArrowRight,
  RefreshCw,
  BookOpen,
  Loader2,
} from 'lucide-react';
import { RoleGuard } from '@/auth/components/RoleGuard';
import {
  useGetLearnTopicsQuery,
  useGetLearnArticlesQuery,
  useGetLearnGlossaryQuery,
  useGetLearnQuizQuery,
  useGetLearnWebinarsQuery,
  useGetInvestmentEducationsQuery,
} from '@/auth/services/adminApi';

function safeLength(data: unknown, fieldName?: string): number {
  if (!data) return 0;
  const outer = data as { data?: unknown };
  const raw = (outer.data !== undefined ? outer.data : data) as Record<string, unknown>;
  if (Array.isArray(raw)) return raw.length;
  const named = fieldName ? raw?.[fieldName] : undefined;
  if (Array.isArray(named)) return named.length;
  if (Array.isArray(raw?.items)) return raw.items.length;
  if (Array.isArray(raw?.data)) return raw.data.length;
  if (typeof raw?.totalCount === 'number') return raw.totalCount;
  return 0;
}

export default function LearnOverviewPage() {
  return (
    <RoleGuard allowedRoles={['SuperAdmin', 'Control']}>
      <LearnOverviewContent />
    </RoleGuard>
  );
}

function LearnOverviewContent() {
  const router = useRouter();
  const [navigatingSection, setNavigatingSection] = useState<string | null>(null);

  const handleNavigate = (title: string, href: string) => {
    setNavigatingSection(title);
    router.push(href);
  };

  const {
    data: educationData,
    isFetching: fetchingEducation,
    isError: failedEducation,
    refetch: refetchEducation,
  } = useGetInvestmentEducationsQuery();

  const {
    data: topicsData,
    isFetching: fetchingTopics,
    isError: failedTopics,
    refetch: refetchTopics,
  } = useGetLearnTopicsQuery();

  const {
    data: articlesData,
    isFetching: fetchingArticles,
    isError: failedArticles,
    refetch: refetchArticles,
  } = useGetLearnArticlesQuery();

  const {
    data: glossaryData,
    isFetching: fetchingGlossary,
    isError: failedGlossary,
    refetch: refetchGlossary,
  } = useGetLearnGlossaryQuery();

  const {
    data: quizData,
    isFetching: fetchingQuiz,
    isError: failedQuiz,
    refetch: refetchQuiz,
  } = useGetLearnQuizQuery();

  const {
    data: webinarsData,
    isFetching: fetchingWebinars,
    isError: failedWebinars,
    refetch: refetchWebinars,
  } = useGetLearnWebinarsQuery();

  const educationCount = safeLength(educationData);
  const topicsCount = safeLength(topicsData);
  const articlesCount = safeLength(articlesData);
  const glossaryCount = safeLength(glossaryData);
  const quizCount = safeLength(quizData, 'questions');
  const webinarsCount = safeLength(webinarsData);

  const isLoadingAny =
    fetchingEducation ||
    fetchingTopics ||
    fetchingArticles ||
    fetchingGlossary ||
    fetchingQuiz ||
    fetchingWebinars;

  const handleRefreshAll = () => {
    refetchEducation();
    refetchTopics();
    refetchArticles();
    refetchGlossary();
    refetchQuiz();
    refetchWebinars();
  };

  const sections = [
    { title: 'Investment previews', count: failedEducation ? '—' : educationCount, description: 'How each investment works: risk, capital, returns and withdrawals.', href: '/dashboard/retail/education', Icon: BookOpen, colour: '#961A1C' },
    { title: 'Articles', count: failedArticles ? '—' : articlesCount, description: 'Guides, market insight and reading material.', href: '/dashboard/learn/articles', Icon: FileText, colour: '#2f4ce0' },
    { title: 'Topics', count: failedTopics ? '—' : topicsCount, description: 'The categories that organise articles.', href: '/dashboard/learn/topics', Icon: FolderTree, colour: '#c2410c' },
    { title: 'Glossary', count: failedGlossary ? '—' : glossaryCount, description: 'Financial terms in plain words.', href: '/dashboard/learn/glossary', Icon: BookMarked, colour: '#0f8a5f' },
    { title: 'Quiz questions', count: failedQuiz ? '—' : quizCount, description: 'Multiple-choice checks on what investors understood.', href: '/dashboard/learn/quiz', Icon: HelpCircle, colour: '#7c3aed' },
    { title: 'Webinars', count: failedWebinars ? '—' : webinarsCount, description: 'Recorded masterclasses and tutorials.', href: '/dashboard/learn/webinars', Icon: Video, colour: '#be185d' },
  ];

  return (
    <div className="w-full pb-12">
      <section className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[30px] font-bold leading-tight tracking-[-0.03em] text-gray-950 dark:text-white">Customer Education</h1>
          <p className="mt-2 max-w-[60ch] text-sm text-gray-600 dark:text-gray-400">Everything retail investors read, watch and answer in the mobile app.</p>
        </div>
        <button
          type="button"
          onClick={handleRefreshAll}
          disabled={isLoadingAny}
          className="btn-quiet self-start sm:self-auto"
        >
          <RefreshCw size={14} className={isLoadingAny ? 'animate-spin' : ''} /> Refresh
        </button>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sections.map(({ title, count, description, href, Icon, colour }) => (
          <button
            key={title}
            type="button"
            onClick={() => handleNavigate(title, href)}
            disabled={navigatingSection === title}
            className="flex cursor-pointer flex-col rounded-3xl p-6 text-left text-white transition-transform hover:-translate-y-1 disabled:opacity-80"
            style={{ background: colour }}
          >
            <span className="flex w-full items-start justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white" style={{ color: colour }}>
                <Icon size={24} />
              </span>
              <span className="text-[44px] font-bold leading-none tabular-nums tracking-[-0.03em]">
                {isLoadingAny ? <span className="block h-10 w-14 animate-pulse rounded bg-white/25" /> : count}
              </span>
            </span>
            <span className="mt-8 text-xl font-bold">{title}</span>
            <span className="mb-5 mt-1 text-sm text-white/85">{description}</span>
            <span className="mt-auto inline-flex items-center gap-2 self-start rounded-xl bg-[#0c0c0e] px-4 py-2 text-[13px] font-semibold">
              Manage {navigatingSection === title ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

