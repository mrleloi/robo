import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  RoleEntity,
  RolePermissionEntity,
} from '@persistence/entities/authorization';
import { roleSeedData, type PermissionSeed } from './authorization-seed.data';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';

@Injectable()
export class AuthorizationSeedService {
  constructor(
    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,
    @InjectRepository(RolePermissionEntity)
    private readonly permissionRepository: Repository<RolePermissionEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async run() {
    console.log('🔐 Seeding authorization (roles & permissions)...');

    // Seed roles and permissions
    await this.seedRoles();

    console.log('✨ Authorization seeding completed!');
  }

  private async seedRoles() {
    for (const roleSeed of roleSeedData) {
      // Check if role already exists
      const existingRole = await this.roleRepository.findOne({
        where: { name: roleSeed.name },
      });

      if (existingRole) {
        console.log(`  ⏭️  Role already exists: ${roleSeed.name}`);
        // Update permissions for existing role
        await this.syncPermissions(existingRole.id, roleSeed.permissions);
        continue;
      }

      // Generate role ID
      const roleId = await this.idGenerator.generate(EntityTypes.ROLE);

      // Create role
      const role = this.roleRepository.create({
        id: roleId,
        name: roleSeed.name,
        displayName: roleSeed.displayName,
        description: roleSeed.description,
        isSystem: roleSeed.isSystem,
        userType: roleSeed.userType,
      });

      await this.roleRepository.save(role);
      console.log(`  ✅ Created role: ${roleId} - ${roleSeed.displayName}`);

      // Create permissions for this role
      for (const permSeed of roleSeed.permissions) {
        const permId = await this.idGenerator.generate(
          EntityTypes.ROLE_PERMISSION,
        );
        const permission = this.permissionRepository.create({
          id: permId,
          roleId: roleId,
          permissionCode: permSeed.code,
          resource: permSeed.resource,
          action: permSeed.action,
          scope: permSeed.scope,
        });
        await this.permissionRepository.save(permission);
      }
      console.log(
        `     Added ${roleSeed.permissions.length} permissions to ${roleSeed.name}`,
      );
    }
  }

  private async syncPermissions(roleId: string, permissions: PermissionSeed[]) {
    // Get existing permissions for this role
    const existingPermissions = await this.permissionRepository.find({
      where: { roleId },
    });

    const existingByCode = new Map(
      existingPermissions.map((p) => [p.permissionCode, p]),
    );
    const newCodes = new Set(permissions.map((p) => p.code));

    // Add missing permissions or update scope on existing ones
    for (const permSeed of permissions) {
      const existing = existingByCode.get(permSeed.code);
      if (!existing) {
        const permId = await this.idGenerator.generate(
          EntityTypes.ROLE_PERMISSION,
        );
        const permission = this.permissionRepository.create({
          id: permId,
          roleId: roleId,
          permissionCode: permSeed.code,
          resource: permSeed.resource,
          action: permSeed.action,
          scope: permSeed.scope,
        });
        await this.permissionRepository.save(permission);
        console.log(`     Added permission: ${permSeed.code}`);
      } else if (existing.scope !== permSeed.scope) {
        // Update scope if it changed
        existing.scope = permSeed.scope;
        await this.permissionRepository.save(existing);
        console.log(
          `     Updated scope: ${permSeed.code} -> ${permSeed.scope}`,
        );
      }
    }

    // Remove permissions that are no longer in the seed data
    for (const existing of existingPermissions) {
      if (!newCodes.has(existing.permissionCode)) {
        await this.permissionRepository.delete({ id: existing.id });
        console.log(`     Removed permission: ${existing.permissionCode}`);
      }
    }
  }

  /**
   * Clear all authorization data for refresh seeding
   * Deletes in reverse order of dependencies
   */
  async clear() {
    console.log('  Clearing authorization data...');

    // Delete permissions first (depends on roles)
    await this.permissionRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared role permissions');

    await this.roleRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared roles');
  }
}
