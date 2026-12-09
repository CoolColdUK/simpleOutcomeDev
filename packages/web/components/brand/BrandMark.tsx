import Image from 'next/image';

export default function BrandMark({size = 28}: {readonly size?: number}) {
  return <Image src="/brand/mark.svg" width={size} height={size} alt="" />;
}
