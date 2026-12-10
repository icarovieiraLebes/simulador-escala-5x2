/**
 * Cópia da grade fora da tela, no tamanho real (1080 px), só para gerar a imagem — assim o
 * download funciona em qualquer aba e no celular, sem depender do que está visível.
 */
import GradeImagem from '../visoes/GradeImagem.jsx';

/**
 * @param {{escala: object, filial: string, codigoParametros: string, dataGeracao: Date|null, ref: import('react').Ref<HTMLDivElement>}} props
 */
export default function GradeParaExportar({ ref, ...props }) {
  return (
    <div
      aria-hidden="true"
      inert
      style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none', zIndex: -1 }}
    >
      <GradeImagem ref={ref} {...props} />
    </div>
  );
}
