import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { HomeView } from '@/components/views/HomeView';
import { MomentsView } from '@/components/views/MomentsView';
import { SameMomentView } from '@/components/views/SameMomentView';
import { MemoriesView } from '@/components/views/MemoriesView';
import { CapsulesView } from '@/components/views/CapsulesView';
import { OurWorldView } from '@/components/views/OurWorldView';
import {
  DEMO_PARTNERS,
  createDemoMoment,
  createDemoObject,
  loadDemoState,
  projectDemoCapsules,
  projectDemoSessions,
  resetDemoState,
  saveDemoState,
  type DemoState,
} from '@/lib/demoStore';
import { todayIsoDate } from '@/lib/format';

export function DemoAppPage() {
  const [state, setState] = useState<DemoState>(() => loadDemoState());

  useEffect(() => {
    saveDemoState(state);
  }, [state]);

  const user = DEMO_PARTNERS[state.activePartnerId];
  const projectedSessions = projectDemoSessions(state.sameMomentSessions, user.id);
  const projectedCapsules = projectDemoCapsules(state.capsules, user.id);

  // Sample Spotify presence clearly labeled as fictional sample data.
  const isAlex = state.activePartnerId === 'demo-alex';
  const samListening = {
    userId: 'demo-sam',
    name: 'Sam',
    connected: true,
    displayName: 'Sam',
    isPlaying: true,
    title: 'Apocalypse',
    artist: 'Cigarettes After Sex',
    album: 'Cigarettes After Sex',
    albumArtUrl: null,
    trackUrl: 'https://open.spotify.com/search/Apocalypse%20Cigarettes%20After%20Sex',
    playedAt: new Date().toISOString(),
    progressMs: 74000,
    durationMs: 290000,
    isSample: true,
  };
  const alexListening = {
    userId: 'demo-alex',
    name: 'Alex',
    connected: true,
    displayName: 'Alex',
    isPlaying: false,
    title: 'Pink + White',
    artist: 'Frank Ocean',
    album: 'Blonde',
    albumArtUrl: null,
    trackUrl: 'https://open.spotify.com/search/Pink%20White%20Frank%20Ocean',
    playedAt: new Date(Date.now() - 22 * 60_000).toISOString(),
    progressMs: null,
    durationMs: 184000,
    isSample: true,
  };
  const selfListening = isAlex ? alexListening : samListening;
  const partnerListening = isAlex ? samListening : alexListening;

  function switchPartner(id: 'demo-alex' | 'demo-sam') {
    setState((prev) => ({ ...prev, activePartnerId: id }));
  }

  function handleReset() {
    setState(resetDemoState());
  }

  function handleCreateMoment(payload: Parameters<typeof createDemoMoment>[1]) {
    setState((prev) => createDemoMoment(prev, payload));
  }

  function handleSaveMomentToMemory(momentId: string) {
    setState((prev) => {
      const target = prev.moments.find((m) => m.id === momentId);
      if (!target || target.savedAsMemory) return prev;
      const newMemory = {
        id: `dmem-${Date.now()}`,
        spaceId: prev.space.id,
        sourceType: 'moment' as const,
        sourceId: target.id,
        title: target.songTitle
          ? `listening to ${target.songTitle}`
          : `a moment from ${target.authorName.toLowerCase()}`,
        body: target.body,
        authorLabel: target.authorName,
        mediaUrl: target.mediaUrl || null,
        memoryDate: todayIsoDate(),
        isSeeded: false,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        moments: prev.moments.map((m) =>
          m.id === momentId ? { ...m, savedAsMemory: true } : m
        ),
        memories: [newMemory, ...prev.memories],
      };
    });
  }

  function handleStartSameMoment(promptId?: string, promptText?: string) {
    setState((prev) => {
      const chosen =
        promptText ||
        prev.prompts.find((p) => p.id === promptId)?.promptText ||
        prev.prompts[0].promptText;
      const next = {
        id: `dsm-${Date.now()}`,
        spaceId: prev.space.id,
        promptText: chosen,
        status: 'open' as const,
        responses: [],
        revealedAt: null,
        savedAsMemory: false,
        isSeeded: false,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, sameMomentSessions: [next, ...prev.sameMomentSessions] };
    });
  }

  function handleRespondSameMoment(sessionId: string, body: string) {
    setState((prev) => {
      const author = DEMO_PARTNERS[prev.activePartnerId];
      return {
        ...prev,
        sameMomentSessions: prev.sameMomentSessions.map((s) => {
          if (s.id !== sessionId || s.status === 'revealed') return s;
          const withoutSelf = s.responses.filter((r) => r.authorId !== author.id);
          const updated = [
            ...withoutSelf,
            {
              authorId: author.id,
              authorName: author.displayName,
              body,
              createdAt: new Date().toISOString(),
            },
          ];
          return {
            ...s,
            responses: updated,
            status: updated.length >= 2 ? 'ready' : 'open',
          };
        }),
      };
    });
  }

  function handleRevealSameMoment(sessionId: string) {
    setState((prev) => ({
      ...prev,
      sameMomentSessions: prev.sameMomentSessions.map((s) => {
        if (s.id !== sessionId || s.responses.length < 2) return s;
        return {
          ...s,
          status: 'revealed',
          revealedAt: new Date().toISOString(),
        };
      }),
    }));
  }

  function handleSaveSameMomentMemory(sessionId: string) {
    setState((prev) => {
      const session = prev.sameMomentSessions.find((s) => s.id === sessionId);
      if (!session || session.status !== 'revealed' || session.savedAsMemory) return prev;
      const first = session.responses[0];
      const second = session.responses[1];
      const newMemory = {
        id: `dmem-${Date.now()}`,
        spaceId: prev.space.id,
        sourceType: 'same_moment' as const,
        sourceId: session.id,
        title: session.promptText,
        body: first?.body || '',
        partnerBody: second?.body || null,
        authorLabel: first?.authorName || null,
        partnerLabel: second?.authorName || null,
        memoryDate: todayIsoDate(),
        isSeeded: false,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        sameMomentSessions: prev.sameMomentSessions.map((s) =>
          s.id === sessionId ? { ...s, savedAsMemory: true } : s
        ),
        memories: [newMemory, ...prev.memories],
      };
    });
  }

  function handleCreateCapsule(payload: { title: string; body: string; openAt: string }) {
    setState((prev) => {
      const author = DEMO_PARTNERS[prev.activePartnerId];
      const next = {
        id: `dcap-${Date.now()}`,
        spaceId: prev.space.id,
        authorId: author.id,
        authorName: author.displayName,
        title: payload.title,
        body: payload.body,
        openAt: payload.openAt,
        openedAt: null,
        isSeeded: false,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, capsules: [next, ...prev.capsules] };
    });
  }

  function handleOpenCapsule(capsuleId: string) {
    setState((prev) => ({
      ...prev,
      capsules: prev.capsules.map((c) => {
        if (c.id !== capsuleId) return c;
        if (new Date(c.openAt).getTime() > Date.now()) return c;
        return { ...c, openedAt: new Date().toISOString() };
      }),
    }));
  }

  function handleAddObject(payload: Parameters<typeof createDemoObject>[1]) {
    setState((prev) => createDemoObject(prev, payload));
  }

  return (
    <AppShell
      basePath="/app/demo"
      user={user}
      space={state.space}
      isDemo
      onSwitchDemoPartner={switchPartner}
      onResetDemo={handleReset}
    >
      <Routes>
        <Route
          index
          element={
            <HomeView
              basePath="/app/demo"
              user={user}
              space={state.space}
              moments={state.moments}
              sameMomentSessions={projectedSessions}
              memories={state.memories}
              capsules={projectedCapsules}
              selfListening={selfListening}
              partnerListening={partnerListening}
              isDemo
              onSaveMomentToMemory={handleSaveMomentToMemory}
            />
          }
        />
        <Route
          path="moments"
          element={
            <MomentsView
              user={user}
              moments={state.moments}
              isDemo
              onCreateMoment={handleCreateMoment}
              onSaveToMemory={handleSaveMomentToMemory}
            />
          }
        />
        <Route
          path="same-moment"
          element={
            <SameMomentView
              user={user}
              space={state.space}
              prompts={state.prompts}
              sessions={projectedSessions}
              isDemo
              onSwitchDemoPartner={switchPartner}
              onStartSession={handleStartSameMoment}
              onRespond={handleRespondSameMoment}
              onReveal={handleRevealSameMoment}
              onSaveMemory={handleSaveSameMomentMemory}
            />
          }
        />
        <Route path="memories" element={<MemoriesView memories={state.memories} />} />
        <Route
          path="capsules"
          element={
            <CapsulesView
              capsules={projectedCapsules}
              onCreateCapsule={handleCreateCapsule}
              onOpenCapsule={handleOpenCapsule}
            />
          }
        />
        <Route
          path="our-world"
          element={
            <OurWorldView
              basePath="/app/demo"
              objects={state.sharedObjects}
              memories={state.memories}
              moments={state.moments}
              onAddObject={handleAddObject}
              onDeleteObject={(id) => {
                setState((prev) => ({
                  ...prev,
                  sharedObjects: prev.sharedObjects.filter((o) => o.id !== id),
                }));
              }}
            />
          }
        />
        <Route
          path="*"
          element={
            <HomeView
              basePath="/app/demo"
              user={user}
              space={state.space}
              moments={state.moments}
              sameMomentSessions={projectedSessions}
              memories={state.memories}
              capsules={projectedCapsules}
              isDemo
              onSaveMomentToMemory={handleSaveMomentToMemory}
            />
          }
        />
      </Routes>
    </AppShell>
  );
}
