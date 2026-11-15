import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter, RouterProvider, useParams } from "react-router";
import { normalizeRoomCode } from "../shared/codes";
import { CenterMessage } from "./components/ui";

// Cada tela é carregada sob demanda: o celular das equipes não baixa o código do painel/telão.
const HomePage = lazy(() => import("./pages/HomePage").then((m) => ({ default: m.HomePage })));
const SlidesPage = lazy(() => import("./pages/SlidesPage").then((m) => ({ default: m.SlidesPage })));
const CreateRoomPage = lazy(() => import("./pages/CreateRoomPage").then((m) => ({ default: m.CreateRoomPage })));
const LivePresenterPage = lazy(() => import("./pages/PresenterPage").then((m) => ({ default: m.LivePresenterPage })));
const RehearsalPresenterPage = lazy(() => import("./pages/PresenterPage").then((m) => ({ default: m.RehearsalPresenterPage })));
const LiveScreenPage = lazy(() => import("./pages/ScreenPage").then((m) => ({ default: m.LiveScreenPage })));
const RemotePage = lazy(() => import("./pages/RemotePage").then((m) => ({ default: m.RemotePage })));
const FollowPage = lazy(() => import("./pages/RemotePage").then((m) => ({ default: m.FollowPage })));
const RehearsalScreenPage = lazy(() => import("./pages/ScreenPage").then((m) => ({ default: m.RehearsalScreenPage })));
const LiveMonitorPage = lazy(() => import("./pages/MonitorPage").then((m) => ({ default: m.LiveMonitorPage })));
const RehearsalMonitorPage = lazy(() => import("./pages/MonitorPage").then((m) => ({ default: m.RehearsalMonitorPage })));
const TeamPage = lazy(() => import("./pages/TeamPage").then((m) => ({ default: m.TeamPage })));

function Page({ children }: { children: ReactNode }) {
  return <Suspense fallback={<div className="min-h-screen bg-bg" aria-busy="true" />}>{children}</Suspense>;
}

function WithCode({ render }: { render: (code: string) => ReactNode }) {
  const { code = "" } = useParams();
  return <Page>{render(normalizeRoomCode(code))}</Page>;
}

function NotFound() {
  return (
    <CenterMessage title="Página não encontrada">
      <a href="/" className="text-sm">
        Voltar ao início
      </a>
    </CenterMessage>
  );
}

const router = createBrowserRouter([
  { path: "/", element: <Page><HomePage /></Page> },
  { path: "/slides", element: <Page><SlidesPage /></Page> },
  { path: "/sala", element: <Page><CreateRoomPage /></Page> },
  { path: "/apresentador/:code", element: <WithCode render={(c) => <LivePresenterPage key={c} code={c} />} /> },
  { path: "/telao/:code", element: <WithCode render={(c) => <LiveScreenPage key={c} code={c} />} /> },
  { path: "/controle/:code", element: <WithCode render={(c) => <RemotePage key={c} code={c} />} /> },
  { path: "/acompanhar/:code", element: <WithCode render={(c) => <FollowPage key={c} code={c} />} /> },
  { path: "/monitor/:code", element: <WithCode render={(c) => <LiveMonitorPage key={c} code={c} />} /> },
  { path: "/entrar", element: <Page><TeamPage code={null} /></Page> },
  { path: "/entrar/:code", element: <WithCode render={(c) => <TeamPage key={c} code={c} />} /> },
  { path: "/ensaio", element: <Page><RehearsalPresenterPage /></Page> },
  { path: "/ensaio/telao", element: <Page><RehearsalScreenPage /></Page> },
  { path: "/ensaio/monitor", element: <Page><RehearsalMonitorPage /></Page> },
  { path: "*", element: <NotFound /> },
]);

export function App() {
  return <RouterProvider router={router} />;
}
