import { useEffect, useState } from 'react'
import { useCourses } from '../hooks/useCourses'
import { usePublicBranding } from '../hooks/useConfiguration'
import { GraduationCap, Clock, ShoppingCart, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import Skeleton from '../components/atoms/Skeleton'
import ErrorState from '../components/atoms/ErrorState'
import PublicHeader from '../components/organisms/PublicHeader'
import PublicFooter from '../components/organisms/PublicFooter'
import CourseImage from '../components/molecules/CourseImage'
import SearchBar from '../components/molecules/SearchBar'
import { useCart } from '../context/cart'
import { config } from '../config'
import { formatCurrency, waLink } from '../types/course'

export default function CatalogPage() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const { data: courses, isLoading, isError } = useCourses({
    limit: 2000,
    catalog: true,
    search: debouncedSearch || undefined,
  })
  const { data: pub } = usePublicBranding()
  const contactPhone = pub?.contact_phone || config.contactPhone
  const { add } = useCart()

  const published = (courses || []).filter((c) => c.status === 'published')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  function handleAdd(id: number, title: string, price: number) {
    add({ id, title, price })
    toast.success('Curso agregado al carrito')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicHeader useTenantLogo />

      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Catálogo de Cursos</h1>
          <p className="mt-3 text-slate-500">Explora, agrega al carrito y paga de forma independiente</p>
        </div>
        <div className="mx-auto mb-4 max-w-xl">
          <SearchBar value={search} onChange={setSearch} placeholder="Buscar curso por nombre..." />
        </div>
        {!isLoading && !isError && (
          <p className="mb-6 text-center text-sm text-slate-500">
            {published.length} curso{published.length === 1 ? '' : 's'}
            {debouncedSearch ? ` para “${debouncedSearch}”` : ''}
          </p>
        )}

        {isError ? (
          <ErrorState className="mx-auto max-w-lg" />
        ) : isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6">
                <Skeleton className="h-5 w-3/4 mb-3" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        ) : published.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <GraduationCap className="mx-auto h-12 w-12 text-slate-300" />
            <p className="mt-4 text-lg font-medium text-slate-600">
              {debouncedSearch ? `No encontramos cursos para “${debouncedSearch}”` : 'No hay cursos disponibles por el momento'}
            </p>
            <p className="mt-1 text-sm text-slate-400">
              {debouncedSearch ? 'Prueba con otra palabra o revisa la ortografía.' : 'Vuelve a consultar más tarde.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {published.map((course) => {
              const forSale = course.is_for_sale && Number(course.price) > 0
              return (
                <div key={course.id} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-slate-200/60 motion-reduce:hover:translate-y-0">
                  <CourseImage courseId={course.id} title={course.title} hasImage={course.has_image} variant="cover" />
                  <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-lg font-semibold text-slate-900 group-hover:text-emerald-600 transition-colors">{course.title}</h3>
                  {course.description && <p className="mt-2 text-sm text-slate-500 line-clamp-3">{course.description}</p>}
                  <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Curso disponible</span>
                  </div>

                  <div className="mt-auto pt-4">
                    {forSale ? (
                      <>
                        <p className="mb-3 text-right font-display text-2xl font-extrabold tracking-tight text-emerald-600 tabular-nums sm:text-3xl">{formatCurrency(course.price)}</p>
                        <button
                          type="button"
                          onClick={() => handleAdd(course.id, course.title, Number(course.price))}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
                        >
                          <ShoppingCart className="h-4 w-4" />
                          Agregar al carrito
                        </button>
                      </>
                    ) : (
                      <p className="mb-2 text-right text-sm text-slate-400">No disponible para compra</p>
                    )}
                    <a
                      href={waLink(contactPhone, `Hola, me interesa el curso "${course.title}". ¿Me das más información?`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-500 px-4 py-2 text-sm font-medium text-emerald-600 hover:bg-emerald-50 transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Consultar con un asesor
                    </a>
                  </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <PublicFooter />
    </div>
  )
}