import { useState } from 'react'
import { Boton, Navbar } from './components'
import { TEXTOS } from './config'
import { BotonReportar, ControlesSesion, PuertaSesion, PaginaInspector, PaginaQuePerdiste, PaginaReportar, useEsProfesor } from './features'
import { useModoRespaldo, useNavegacion } from './hooks'
import {
  PaginaConfirmacion, PaginaDetalle, PaginaInicio, PaginaListado, PaginaLogin, PaginaReclamo,
} from './pages'
import { servicioAuth } from './services'
import type { ResultadoReclamo, Vista } from './types'

// Entrada: nada · Proceso: única fuente de verdad de la navegación; elige la página según Vista
// Salida: layout con Navbar, la vista actual y un pie con acceso al modo inspector.
export default function App() {
  const { vista, irA, volver } = useNavegacion()
  const [mensajeResultado, setMensajeResultado] = useState<string | undefined>()
  const esProfesor = useEsProfesor()
  const modoRespaldo = useModoRespaldo()

  function irAReclamo(id: number) {
    irA(servicioAuth.estaAutenticado() ? { tipo: 'reclamo', id } : { tipo: 'login' })
  }

  function mostrarResultado(resultado: ResultadoReclamo) {
    setMensajeResultado(resultado.mensaje)
    irA({ tipo: 'confirmacion', resultado: resultado.ok ? 'exito' : 'error' })
  }

  return (
    <PuertaSesion>
    <div className="min-h-dvh bg-fondo text-texto">
      <Navbar vistaActual={vista} onIr={irA} extra={<ControlesSesion />} />
      {modoRespaldo && (
        <p role="status" className="border-b border-alerta bg-superficie px-4 py-2 text-center text-sm">{TEXTOS.app.respaldo}</p>
      )}
      <main id="contenido-principal" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-6 outline-none">
        {renderizarVista(vista)}
      </main>
      {vista.tipo === 'listado' && <BotonReportar onReportar={() => irA({ tipo: 'reportar' })} />}
      <footer aria-label={TEXTOS.pie.etiqueta} className="border-t border-borde bg-superficie">
        <div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-2 px-4 pb-20 pt-2">
          <Boton variante="texto" onClick={() => irA({ tipo: 'reportar' })}>{TEXTOS.pie.reportar}</Boton>
          <Boton variante="texto" onClick={() => irA({ tipo: 'coincidencias' })}>{TEXTOS.pie.quePerdiste}</Boton>
          {esProfesor && (
            <Boton variante="texto" onClick={() => irA({ tipo: 'inspector' })}>{TEXTOS.pie.modoInspector}</Boton>
          )}
        </div>
      </footer>
    </div>
    </PuertaSesion>
  )

  function renderizarVista(actual: Vista) {
    switch (actual.tipo) {
      case 'inicio':
        return <PaginaInicio onVerObjetos={() => irA({ tipo: 'listado' })} onReportar={() => irA({ tipo: 'reportar' })}
          onQuePerdiste={() => irA({ tipo: 'coincidencias' })} />
      case 'login':
        return <PaginaLogin onVolver={volver} />
      case 'listado':
        return <PaginaListado onAbrir={(id) => irA({ tipo: 'detalle', id })} onVolver={() => irA({ tipo: 'inicio' })} />
      case 'detalle':
        return <PaginaDetalle id={actual.id} onReclamar={irAReclamo} onVolver={() => irA({ tipo: 'listado' })} />
      case 'reclamo':
        return <PaginaReclamo id={actual.id} onResultado={mostrarResultado} onCancelar={volver} />
      case 'confirmacion':
        return <PaginaConfirmacion resultado={actual.resultado} mensaje={mensajeResultado} onVolverListado={() => irA({ tipo: 'listado' })} />
      case 'inspector':
        return esProfesor ? <PaginaInspector onAbrir={(id) => irA({ tipo: 'detalle', id })} /> : <PaginaInicio onVerObjetos={() => irA({ tipo: 'listado' })}
          onReportar={() => irA({ tipo: 'reportar' })} onQuePerdiste={() => irA({ tipo: 'coincidencias' })} />
      case 'reportar':
        return <PaginaReportar onCancelar={volver} onRegistrado={(id) => irA({ tipo: 'detalle', id })} />
      case 'coincidencias':
        return <PaginaQuePerdiste onAbrir={(id) => irA({ tipo: 'detalle', id })} onVerListado={() => irA({ tipo: 'listado' })} />
    }
  }
}
