export function validateDateRange(startDate: string, endDate: string, today: string): string | null {
  if (!startDate || !endDate) {
    return "Debes enviar ambas fechas";
  }
  if ([startDate, endDate].some((date) => {
    if (date.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return true;
    const parsed = new Date(`${date}T00:00:00Z`);
    return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date;
  })) {
    return "Las fechas deben ser válidas y tener formato YYYY-MM-DD";
  }
  // El rango invertido tiene prioridad sobre las fechas futuras en ambas capas.
  if (startDate > endDate) {
    return "La fecha inicial no puede ser posterior a la fecha final";
  }
  if (startDate > today || endDate > today) {
    return "Las fechas no pueden ser posteriores a hoy";
  }
  return null;
}

export function validateFullMonthRange(startDate: string, endDate: string): string | null {
  const yearMonth = startDate.slice(0, 7);
  const monthEnd = new Date(`${yearMonth}-01T00:00:00Z`);
  // El día 0 del mes siguiente es el último del mes solicitado, también en años bisiestos.
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
  if (startDate !== `${yearMonth}-01` || endDate !== `${yearMonth}-${monthEnd.getUTCDate()}`) {
    return "Selecciona un mes calendario completo, desde el día 1 hasta el último día del mes.";
  }
  return null;
}
