import { lazy, Suspense } from 'react'
import { RouterProvider, useRouter } from './router'
import { Shell } from '../components/layout/Shell'
import { NotFound } from '../components/layout/NotFound'
import HomePage from '../features/home/HomePage'

// Страницы — отдельные чанки (bundle-dynamic-imports)
const CatalogPage = lazy(() => import('../features/catalog/CatalogPage'))
const TopicPage = lazy(() => import('../features/topic/TopicPage'))
const ClusterMapPage = lazy(() => import('../features/cluster-map/ClusterMapPage'))
const SimulatorIndex = lazy(() => import('../features/simulator/SimulatorIndex'))
const SimulatorPage = lazy(() => import('../features/simulator/SimulatorPage'))
const RoadmapPage = lazy(() => import('../features/roadmap/RoadmapPage'))
const InterviewPage = lazy(() => import('../features/interview/InterviewPage'))

function Routes() {
  const { location } = useRouter()
  const [first, second] = location.segments

  switch (first) {
    case undefined:
      return <HomePage />
    case 'topics':
      return <CatalogPage key="topics" />
    case 'topic':
      return second ? <TopicPage key={second} id={second} /> : <NotFound />
    case 'map':
      return <ClusterMapPage key="map" />
    case 'sim':
      return second ? <SimulatorPage key={second} id={second} /> : <SimulatorIndex key="sim" />
    case 'roadmap':
      return <RoadmapPage key="roadmap" />
    case 'interview':
      return <InterviewPage key="interview" />
    default:
      return <NotFound />
  }
}

export function App() {
  return (
    <RouterProvider>
      <Shell>
        <Suspense fallback={<div className="loading">Загрузка…</div>}>
          <Routes />
        </Suspense>
      </Shell>
    </RouterProvider>
  )
}
