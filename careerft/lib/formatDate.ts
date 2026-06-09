/**
 * Helper function to format dates without requiring a heavy library like dayjs or moment.
 */

// Format: "MMM D, YYYY" (e.g., "Jun 7, 2026")
export function formatDate(dateString: string | Date): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

// Format: "dddd, MMM D" (e.g., "Sunday, Jun 7")
export function formatDayMonthDate(dateString: string | Date): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });
}

// Format: "dddd, MMMM D, YYYY" (e.g., "Sunday, June 7, 2026")
export function formatFullDate(dateString: string | Date): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

// Format: "h:mm A" (e.g., "2:30 PM")
export function formatTime(dateString: string | Date): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}
