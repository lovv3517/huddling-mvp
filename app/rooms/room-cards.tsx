// 내 후보 방 목록의 카드들이에요. 방 하나가 카드 하나이고, 이름·한 달 실제 비용·출퇴근과 건물 종류 아이콘만 보여요. (docs/design.md)
import Link from "next/link";
import { Amount } from "@/app/amount";
import { CheckBadge } from "@/app/badges";
import { BuildingIcon } from "@/app/building-icon";
import { formatTotal, monthlyCost } from "@/lib/compare";
import { BUILDING_TYPE_LABELS, formatCommute, type Room } from "@/lib/rooms";

export function RoomCards({ rooms }: { rooms: Room[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {rooms.map((room) => {
        const cost = monthlyCost(room);
        return (
          <li key={room.id}>
            <Link href={`/rooms/${room.id}`} className="card flex items-center justify-between gap-3 active:brightness-95">
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-lg font-semibold wrap-anywhere">{room.name}</span>
                <span className="flex flex-wrap items-center gap-2 tabular-nums">
                  <span>
                    한 달{" "}
                    {cost.total === null ? <span className="text-muted">모름</span> : <Amount text={formatTotal(cost)} />}
                  </span>
                  {cost.needsCheck && <CheckBadge />}
                </span>
                {/* 빠진 것이 있으면 합계만 보고 싸다고 오해하지 않게 같이 적어요. */}
                {cost.missing.length > 0 && <span className="text-muted">{cost.missing.join(", ")}</span>}
                <span className="text-muted tabular-nums">
                  {formatCommute(room.commute_minutes, room.commute_transfers) ?? "출퇴근 시간을 아직 안 적었어요"}
                </span>
              </span>
              <BuildingIcon
                type={room.building_type}
                size={64}
                alt={room.building_type ? BUILDING_TYPE_LABELS[room.building_type] : ""}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
