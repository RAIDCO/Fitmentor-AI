// Mantiene la pantalla encendida mientras la vista está abierta (entrenamiento, temporizador).
// Versión tolerante a errores de useKeepAwake: en web o si el sistema lo niega, no falla.
import { useEffect, useId } from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

const liberar = (etiqueta) =>
  Promise.resolve()
    .then(() => deactivateKeepAwake(etiqueta))
    .catch(() => {});

export function usePantallaEncendida() {
  const etiqueta = `fitmentor-${useId()}`;
  useEffect(() => {
    let activa = false;
    let desmontada = false;
    activateKeepAwakeAsync(etiqueta)
      .then(() => {
        activa = true;
        // Si la vista se cerró antes de activarse, se libera de inmediato.
        if (desmontada) liberar(etiqueta);
      })
      .catch(() => {});
    return () => {
      desmontada = true;
      if (activa) liberar(etiqueta);
    };
  }, [etiqueta]);
}
