'use client'

export function SelectCourseButton({
  courseId,
  label = 'Solicitar participação',
}: {
  courseId: string
  label?: string
}) {
  function handleClick() {
    window.dispatchEvent(
      new CustomEvent('select-course-enrollment', {
        detail: { courseId },
      })
    )

    const target = document.getElementById('inscricao')
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex cursor-pointer items-center gap-2 transition-opacity hover:opacity-75"
    >
      <span>{label}</span>
      <span aria-hidden="true">→</span>
    </button>
  )
}