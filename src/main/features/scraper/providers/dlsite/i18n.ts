import { parse, format } from 'date-fns'

export function extractReleaseDateWithLibrary(dateText: string, language: string): string {
  try {
    const normalizedText = dateText.replace(/[.\s]+/g, ' ').trim()
    const numericMatch = normalizedText.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/)
    if (numericMatch) {
      const [, year, month, day] = numericMatch
      const parsedDate = new Date(Number(year), Number(month) - 1, Number(day))
      if (
        parsedDate.getFullYear() === Number(year) &&
        parsedDate.getMonth() === Number(month) - 1
      ) {
        return format(parsedDate, 'yyyy-MM-dd')
      }
    }

    let parsedDate: string | Date | null = null

    if (language.startsWith('en')) {
      // First try to match the "Release date MMM/DD/YYYYY" format
      const dateMatch = normalizedText.match(/([A-Za-z]{3,9})[/-](\d{1,2})[/-](\d{4})/i)

      if (dateMatch) {
        const [_, monthStr, dayStr, yearStr] = dateMatch
        // Construct a date string suitable for parsing, e.g. "Oct 03 2020"
        const formattedDateStr = `${monthStr} ${dayStr} ${yearStr}`
        parsedDate = parse(
          formattedDateStr,
          monthStr.length > 3 ? 'MMMM dd yyyy' : 'MMM dd yyyy',
          new Date()
        )
      }
    } else if (
      language.startsWith('ja') ||
      language.startsWith('zh') ||
      language.startsWith('ko')
    ) {
      // Match Japanese/Chinese format
      const dateMatch = normalizedText.match(/(\d{4})年\s*(\d{1,2})月\s*(\d{1,2})日?/)
      if (dateMatch) {
        const [_, year, month, day] = dateMatch
        parsedDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
      }
    }

    // If parsed successfully, the ISO format date is returned
    if (parsedDate && !isNaN(parsedDate.getTime())) {
      return format(parsedDate, 'yyyy-MM-dd')
    }

    return ''
  } catch (error) {
    console.error('Date parsing error:', error)
    return ''
  }
}
