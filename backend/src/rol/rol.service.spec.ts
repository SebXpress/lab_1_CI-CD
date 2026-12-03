import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Rol } from './entities/rol.entity';
import { RolService } from './rol.service';

describe('RolService', () => {
  let service: RolService;
  let repo: {
    create: jest.Mock<(dto: CreateRolDto) => Rol>;
    save: jest.Mock<(rol: Rol) => Promise<Rol>>;
    find: jest.Mock<() => Promise<Rol[]>>;
    findOneBy: jest.Mock<(id: { id_rol: string }) => Promise<Rol | null>>;
    merge: jest.Mock<(rol: Rol, dto: UpdateRolDto) => Rol>;
    remove: jest.Mock<(rol: Rol) => Promise<Rol>>;
  };

  const ejemplo = (): Rol => ({
    id_rol: '550e8400-e29b-41d4-a716-446655440000',
    nombre: 'Operador',
    descripcion: 'Operador de biblioteca',
    estado: true,
  });

  beforeEach(async () => {
    repo = {
      create: jest.fn<(dto: CreateRolDto) => Rol>(),
      save: jest.fn<(rol: Rol) => Promise<Rol>>(),
      find: jest.fn<() => Promise<Rol[]>>(),
      findOneBy: jest.fn<(id: { id_rol: string }) => Promise<Rol | null>>(),
      merge: jest.fn<(rol: Rol, dto: UpdateRolDto) => Rol>(),
      remove: jest.fn<(rol: Rol) => Promise<Rol>>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolService,
        { provide: getRepositoryToken(Rol), useValue: repo },
      ],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  it('C01: crea y guarda un rol', async () => {
    // ARRANGE
    const rol = ejemplo();
    const dto: CreateRolDto = {
      nombre: rol.nombre,
      descripcion: rol.descripcion,
      estado: rol.estado,
    };
    repo.create.mockReturnValue(rol);
    repo.save.mockResolvedValue(rol);

    // ACT
    const resultado = await service.create(dto);

    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
    expect(resultado).toEqual(rol);
  });

  it('C02: propaga un error al guardar un rol', async () => {
    // ARRANGE
    const rol = ejemplo();
    const dto: CreateRolDto = { nombre: rol.nombre };
    const error = new Error('Error al guardar');
    repo.create.mockReturnValue(rol);
    repo.save.mockRejectedValue(error);

    // ACT
    const resultado = service.create(dto);

    // ASSERT
    await expect(resultado).rejects.toBe(error);
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
  });

  it('C03: devuelve la lista de roles', async () => {
    // ARRANGE
    const roles = [ejemplo()];
    repo.find.mockResolvedValue(roles);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledWith();
    expect(resultado).toEqual(roles);
  });

  it('C04: devuelve una lista vacia si no hay roles', async () => {
    // ARRANGE
    repo.find.mockResolvedValue([]);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledWith();
    expect(resultado).toEqual([]);
  });

  it('C05: devuelve el rol del ID consultado', async () => {
    // ARRANGE
    const rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);

    // ACT
    const resultado = await service.findOne(rol.id_rol);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(resultado).toEqual(rol);
  });

  it('C06: rechaza un ID que no existe', async () => {
    // ARRANGE
    const id = ejemplo().id_rol;
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const resultado = service.findOne(id);

    // ASSERT
    await expect(resultado).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: id });
  });

  it('C07: actualiza y guarda un rol existente', async () => {
    // ARRANGE
    const rol = ejemplo();
    const dto: UpdateRolDto = {
      descripcion: 'Descripcion actualizada',
      estado: false,
    };
    const actualizado = Object.assign(new Rol(), rol, dto);
    repo.findOneBy.mockResolvedValue(rol);
    repo.merge.mockImplementation((entidad, cambios) =>
      Object.assign(entidad, cambios),
    );
    repo.save.mockResolvedValue(actualizado);

    // ACT
    const resultado = await service.update(rol.id_rol, dto);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(repo.merge).toHaveBeenCalledWith(rol, dto);
    expect(repo.save).toHaveBeenCalledWith(actualizado);
    expect(resultado).toEqual(actualizado);
  });

  it('C08: rechaza actualizar un rol inexistente', async () => {
    // ARRANGE
    const id = ejemplo().id_rol;
    const dto: UpdateRolDto = { nombre: 'Cliente' };
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const resultado = service.update(id, dto);

    // ASSERT
    await expect(resultado).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: id });
    expect(repo.merge).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C09: elimina un rol existente', async () => {
    // ARRANGE
    const rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockResolvedValue(rol);

    // ACT
    const resultado = await service.remove(rol.id_rol);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(repo.remove).toHaveBeenCalledWith(rol);
    expect(resultado).toEqual({ message: 'Rol eliminado correctamente' });
  });

  it('C10: rechaza eliminar un rol inexistente', async () => {
    // ARRANGE
    const id = ejemplo().id_rol;
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const resultado = service.remove(id);

    // ASSERT
    await expect(resultado).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: id });
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
