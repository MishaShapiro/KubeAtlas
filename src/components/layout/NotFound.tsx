import { Link } from '../../app/router'

export function NotFound({ what = 'Страница' }: { what?: string }) {
  return (
    <div className="page">
      <div className="not-found card">
        <span className="eyebrow">404 · NotFound</span>
        <h1>{what} не найдена</h1>
        <p className="muted">
          Как Pod без ноды: объект есть только в вашем воображении. Проверьте адрес или начните с главной.
        </p>
        <Link to="/" type="nav-back" className="btn btn-primary">
          На главную
        </Link>
      </div>
    </div>
  )
}
