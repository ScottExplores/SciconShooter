import { ABYSSAL_OCTARCH_RIG_PART_TO_COMPONENT } from './AbyssalOctarchModularPose';

export interface DestroyedBossPartComponent {
  readonly id: string;
  readonly destroyed: boolean;
}

export interface ModularBossDeathPart {
  readonly partId: string;
  readonly role: string;
}

const destroyedById = (
  components: readonly DestroyedBossPartComponent[],
  id: string
) => components.some((component) => component.id === id && component.destroyed);

/**
 * Same visibility rule the live modular boss uses: a broken cannon, claw,
 * wing, tentacle, or helmet stays off the rig. Death fragments must use this
 * rule too, or the intact breakup pose puts those parts back.
 */
export const modularBossPartHiddenByDestroyedComponents = ({
  partId,
  role,
  components,
  octarch = false,
  prismMoth = false
}: {
  partId: string;
  role: string;
  components: readonly DestroyedBossPartComponent[];
  octarch?: boolean;
  prismMoth?: boolean;
}) => {
  if (octarch) {
    const componentId = ABYSSAL_OCTARCH_RIG_PART_TO_COMPONENT[partId];
    return Boolean(componentId && destroyedById(components, componentId));
  }

  if (
    (partId === 'helmet' || partId.includes('helmet'))
    && destroyedById(components, 'helmet')
  ) {
    return true;
  }

  const limbCarriedPart = (
    partId.startsWith('chain.')
    || partId.startsWith('spool.')
    || partId.startsWith('rotary.')
  );
  const sideBreakableRole = (
    role === 'arm'
    || role === 'armor'
    || role === 'pod'
    || limbCarriedPart
  );
  const portComponentPart = (
    partId === 'cannon.port'
    || partId === 'muzzle.port'
    || (sideBreakableRole && (partId.includes('.port') || partId.includes('-port')))
  );
  const starboardComponentPart = (
    partId === 'cannon.starboard'
    || partId === 'muzzle.starboard'
    || (sideBreakableRole && (partId.includes('.starboard') || partId.includes('-starboard')))
  );
  const leftComponentPart = prismMoth && sideBreakableRole && partId.includes('.left');
  const rightComponentPart = prismMoth && sideBreakableRole && partId.includes('.right');

  return (
    ((portComponentPart || leftComponentPart) && destroyedById(components, 'left-cannon'))
    || ((starboardComponentPart || rightComponentPart) && destroyedById(components, 'right-cannon'))
  );
};

export const selectModularBossDeathFragments = <T extends ModularBossDeathPart>(
  fragments: readonly T[],
  components: readonly DestroyedBossPartComponent[],
  options: { octarch?: boolean; prismMoth?: boolean } = {}
) => fragments.filter((fragment) => !modularBossPartHiddenByDestroyedComponents({
  partId: fragment.partId,
  role: fragment.role,
  components,
  octarch: options.octarch,
  prismMoth: options.prismMoth
}));

export const layeredBossDeathPartVisible = (
  componentId: string,
  components: readonly DestroyedBossPartComponent[]
) => !destroyedById(components, componentId);
