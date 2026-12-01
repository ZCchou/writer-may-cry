import { rankNames, type Rank } from '../../shared/types'

const words = { ...rankNames, S: 'Savage!', SS: 'Sick Skills!!', SSS: 'Smokin’ Sexy Style!!!' }

export function RankWord({ rank }: { rank: Rank }) {
  return <span className="rank-evaluation">{words[rank]}</span>
}
