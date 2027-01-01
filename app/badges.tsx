// 여러 화면에서 같이 쓰는 배지예요. 색은 docs/design.md를 따라요.
import type { Room } from "@/lib/rooms";
import { contractLabel } from "@/lib/rooms";

// AI가 캡처에서 읽어 채운 뒤 아직 확인하지 않은 값 (S6)
export function CheckBadge() {
  return <span className="badge badge-check">확인 필요</span>;
}

export function ContractBadge({ type }: { type: NonNullable<Room["contract_type"]> }) {
  return <span className={`badge badge-${type}`}>{contractLabel(type)}</span>;
}
