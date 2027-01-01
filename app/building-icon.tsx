// 건물 종류 아이콘이에요. 같은 종류면 늘 같은 그림을 써요. (docs/design.md)
// "기타"이거나 아직 안 골랐으면 아무것도 보이지 않아요.
import Image from "next/image";
import type { Room } from "@/lib/rooms";

export function BuildingIcon({
  type,
  size,
  alt = "", // 옆에 이름이 글자로 있으면 비워 둬요. 화면 읽어 주는 기능이 두 번 읽지 않게요.
}: {
  type: Room["building_type"];
  size: number;
  alt?: string;
}) {
  if (type === null || type === "other") return null;
  return <Image src={`/room-types/${type}.png`} alt={alt} width={size} height={size} className="shrink-0" />;
}
