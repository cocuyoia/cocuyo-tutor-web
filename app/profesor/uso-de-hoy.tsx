"use client";

import { useEffect, useState } from "react";
import { diaLocal } from "@/lib/conteo/cola";
import { backend } from "@/lib/profesor/cliente";
import { resumirDia, type FilaConteo, type ResumenDia } from "@/lib/profesor/panel";
import { useIdioma } from "../_ui/idioma";
import { Boton, estilos } from "../_ui/ui";
import css from "./profesor.module.css";
import { PROFESOR } from "./textos";

// Lee de la base los conteos de hoy del aula; la RLS solo deja ver aulas propias.
async function leerResumen(aulaId: string): Promise<ResumenDia | null> {
  const { data, error } = await backend().from("conteo")
    .select("dispositivo_id_aleatorio, motor, turnos")
    .eq("aula_id", aulaId).eq("dia", diaLocal(new Date()));
  if (error) {
    console.error("No se pudieron leer los conteos", error);
    return null;
  }
  return resumirDia(data as FilaConteo[]);
}

export default function UsoDeHoy({ aulaId }: { aulaId: string }) {
  const t = PROFESOR[useIdioma()];
  const [resumen, setResumen] = useState<ResumenDia | null>(null);
  const [fallo, setFallo] = useState(false);
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    let vigente = true;
    leerResumen(aulaId).then((leido) => {
      if (!vigente) return;
      setFallo(leido === null);
      if (leido) setResumen(leido);
    });
    return () => { vigente = false; };
  }, [aulaId, vuelta]);

  return (
    <section className={css.seccion} aria-labelledby="uso-de-hoy">
      <div className={css.encabezado}>
        <h2 id="uso-de-hoy" className={css.subtitulo}>{t.uso}</h2>
        <p className={`${estilos.etiqueta} ${estilos.secundario}`}>
          {t.datos}
        </p>
      </div>
      {fallo && <p role="alert">{t.errorUso}</p>}
      {resumen === null && !fallo && <p role="status">{t.cargandoConteos}</p>}
      {resumen && <Cifras resumen={resumen} />}
      <Boton variante="secundario" onClick={() => setVuelta((v) => v + 1)} className={css.botonCorto}>
        {t.actualizar}
      </Boton>
    </section>
  );
}

function Cifras({ resumen }: { resumen: ResumenDia }) {
  const t = PROFESOR[useIdioma()];
  return (
    <>
      <dl className={css.cifras}>
        <div className={estilos.tarjeta}><dt className={estilos.etiqueta}>{t.equipos}</dt>
          <dd className={estilos.porcentaje} data-cifra="equipos">{resumen.equipos}</dd></div>
        <div className={estilos.tarjeta}><dt className={estilos.etiqueta}>{t.turnos}</dt>
          <dd className={estilos.porcentaje} data-cifra="turnos">{resumen.turnos}</dd></div>
      </dl>
      <div className={estilos.tarjeta}>
        <h3 className={css.subtitulo}>{t.motor}</h3>
        <dl className={css.motores}>
          <Motor nombre={t.local} cifra="local" n={resumen.equiposLocal} total={resumen.equipos} />
          <Motor nombre={t.nube} cifra="nube" n={resumen.equiposNube} total={resumen.equipos} />
        </dl>
        <p className={estilos.secundario}>{t.sincronizar}</p>
      </div>
    </>
  );
}

type PropsMotor = { nombre: string; cifra: "local" | "nube"; n: number; total: number };

// La barra repite la cifra escrita al lado: queda fuera del árbol de accesibilidad.
function Motor({ nombre, cifra, n, total }: PropsMotor) {
  const t = PROFESOR[useIdioma()];
  const ancho = total === 0 ? 0 : Math.round((n / total) * 100);
  return (
    <div className={css.motor}>
      <dt>{nombre}</dt>
      <dd data-cifra={cifra}>{t.numEquipos(n)}</dd>
      <dd aria-hidden="true" className={css.barra}>
        <div className={cifra === "local" ? css.rellenoLocal : css.rellenoNube} style={{ width: `${ancho}%` }} />
      </dd>
    </div>
  );
}
