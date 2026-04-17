import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  RoleEntity,
  RolePermissionEntity,
} from '@persistence/entities/authorization';
import { RoleRepository } from '../abstracts/role.repository';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';

@Injectable()
export class RoleRelationalRepository implements RoleRepository {
  constructor(
    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,
    @InjectRepository(RolePermissionEntity)
    private readonly permissionRepository: Repository<RolePermissionEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async findById(id: string): Promise<RoleEntity | null> {
    return this.roleRepository.findOne({
      where: { id },
    });
  }

  async findByIdWithPermissions(id: string): Promise<RoleEntity | null> {
    return this.roleRepository.findOne({
      where: { id },
      relations: ['permissions'],
    });
  }

  async findByName(name: string): Promise<RoleEntity | null> {
    return this.roleRepository.findOne({
      where: { name },
    });
  }

  async findAll(): Promise<RoleEntity[]> {
    return this.roleRepository.find({
      where: {},
      order: { name: 'ASC' },
    });
  }

  async findAllWithPermissions(): Promise<RoleEntity[]> {
    return this.roleRepository.find({
      where: {},
      relations: ['permissions'],
      order: { name: 'ASC' },
    });
  }

  async create(data: Partial<RoleEntity>): Promise<RoleEntity> {
    const id = data.id ?? (await this.idGenerator.generate(EntityTypes.ROLE));
    const entity = this.roleRepository.create({ ...data, id });
    return this.roleRepository.save(entity);
  }

  async update(id: string, data: Partial<RoleEntity>): Promise<RoleEntity> {
    await this.roleRepository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Role ${id} not found after update`);
    }
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    await this.roleRepository.softDelete(id);
  }

  async getPermissionsForRole(roleId: string): Promise<RolePermissionEntity[]> {
    return this.permissionRepository.find({
      where: { roleId },
      order: { permissionCode: 'ASC' },
    });
  }

  async hasPermission(
    roleId: string,
    permissionCode: string,
  ): Promise<boolean> {
    const count = await this.permissionRepository.count({
      where: { roleId, permissionCode },
    });
    return count > 0;
  }

  async addPermissionToRole(
    roleId: string,
    permission: Partial<RolePermissionEntity>,
  ): Promise<RolePermissionEntity> {
    const id =
      permission.id ??
      (await this.idGenerator.generate(EntityTypes.ROLE_PERMISSION));
    const entity = this.permissionRepository.create({
      ...permission,
      id,
      roleId,
    });
    return this.permissionRepository.save(entity);
  }

  async removePermissionFromRole(
    roleId: string,
    permissionCode: string,
  ): Promise<void> {
    await this.permissionRepository.delete({
      roleId,
      permissionCode,
    });
  }
}
