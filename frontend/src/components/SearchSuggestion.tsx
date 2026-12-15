import { useQuery } from '@tanstack/react-query'
import { suggestionsQuery } from '../api/queries'

interface SearchSuggestionProps {
  query: string
  onSelect: (suggestion: string) => void
}

export default function SearchSuggestion({
  query,
  onSelect,
}: SearchSuggestionProps) {
  const { data } = useQuery(
    suggestionsQuery(query.trim()),
  )

  if (query.trim().length < 3 || !data?.suggestion) {
    return null
  }

  const suggestion = data.suggestion

  return (
    <div className="search-suggestion" role="status">
      <span>Возможно, вы имели в виду:</span>

      <button
        type="button"
        onClick={() => onSelect(suggestion)}
      >
        {suggestion}
      </button>
    </div>
  )
}
