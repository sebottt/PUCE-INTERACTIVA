import { Component, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  alerta: (reintentar: () => void) => ReactNode
}

type Estado = { fallo: boolean }

/** Atrapa un error de una parte de la pantalla y muestra un aviso en su lugar, sin tumbar el resto. */
export class LimiteError extends Component<Props, Estado> {
  state: Estado = { fallo: false }

  static getDerivedStateFromError(): Estado {
    return { fallo: true }
  }

  reintentar = () => this.setState({ fallo: false })

  render() {
    return this.state.fallo ? this.props.alerta(this.reintentar) : this.props.children
  }
}
