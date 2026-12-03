import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PersonaService } from './persona.service';
import { Persona } from './entities/persona.entity';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';

describe('PersonaService', () => {
  let service: PersonaService;
  let repo: {
    create: jest.Mock<(dto: CreatePersonaDto) => Persona>;
    save: jest.Mock<(persona: Persona) => Promise<Persona>>;
    find: jest.Mock<() => Promise<Persona[]>>;
    findOneBy: jest.Mock<(id: { id_persona: string }) => Promise<Persona | null>>;
    merge: jest.Mock<(persona: Persona, dto: UpdatePersonaDto) => Persona>;
    remove: jest.Mock<(persona: Persona) => Promise<Persona>>;
  };

  const ejemplo = (): Persona => ({
    id_persona: '550e8400-e29b-41d4-a716-446655440000',
    nombres: 'Moises',
    apellidos: 'Benalcazar',
    identificacion: '1727590182',
    correo: 'benalcazarsebas8173@gmail.com',
    telefono: '0991234567',
    estado: true,
  });

  beforeEach(async () => {
    repo = {
      create: jest.fn<(dto: CreatePersonaDto) => Persona>(),
      save: jest.fn<(persona: Persona) => Promise<Persona>>(),
      find: jest.fn<() => Promise<Persona[]>>(),
      findOneBy: jest.fn<
        (id: { id_persona: string }) => Promise<Persona | null>
      >(),
      merge: jest.fn<(persona: Persona, dto: UpdatePersonaDto) => Persona>(),
      remove: jest.fn<(persona: Persona) => Promise<Persona>>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('C01: crea y guarda persona', async () => {
    // ARRANGE
    const persona = ejemplo();
    const dto: CreatePersonaDto = {
      nombres: persona.nombres,
      apellidos: persona.apellidos,
      identificacion: persona.identificacion,
      correo: persona.correo,
      telefono: persona.telefono,
      estado: persona.estado,
    };
    repo.create.mockReturnValue(persona);
    repo.save.mockResolvedValue(persona);

    // ACT
    const resultado = await service.create(dto);

    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual(persona);
  });

  it('C02: propaga un error al guardar persona', async () => {
    // ARRANGE
    const persona = ejemplo();
    const dto: CreatePersonaDto = {
      nombres: persona.nombres,
      apellidos: persona.apellidos,
      identificacion: persona.identificacion,
      correo: persona.correo,
    };
    const error = new Error('Error al guardar');
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(error);

    // ACT
    const resultado = service.create(dto);

    // ASSERT
    await expect(resultado).rejects.toBe(error);
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
  });

  it('C03: devuelve la lista de personas', async () => {
    // ARRANGE
    const personas = [ejemplo()];
    repo.find.mockResolvedValue(personas);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledWith();
    expect(resultado).toEqual(personas);
  });

  it('C04: devuelve una lista vacia si no hay personas', async () => {
    // ARRANGE
    repo.find.mockResolvedValue([]);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledWith();
    expect(resultado).toEqual([]);
  });

  it('C05: devuelve la persona del ID consultado', async () => {
    // ARRANGE
    const persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);

    // ACT
    const resultado = await service.findOne(persona.id_persona);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_persona: persona.id_persona,
    });
    expect(resultado).toEqual(persona);
  });

  it('C06: rechaza un ID que no existe', async () => {
    // ARRANGE
    const id = ejemplo().id_persona;
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const resultado = service.findOne(id);

    // ASSERT
    await expect(resultado).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
  });

  it('C07: actualiza y guarda una persona existente', async () => {
    // ARRANGE
    const persona = ejemplo();
    const dto: UpdatePersonaDto = { telefono: '0989898980', estado: false };
    const actualizada = { ...persona, ...dto };
    repo.findOneBy.mockResolvedValue(persona);
    repo.merge.mockImplementation((entidad, cambios) =>
      Object.assign(entidad, cambios),
    );
    repo.save.mockResolvedValue(actualizada);

    // ACT
    const resultado = await service.update(persona.id_persona, dto);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_persona: persona.id_persona,
    });
    expect(repo.merge).toHaveBeenCalledWith(persona, dto);
    expect(repo.save).toHaveBeenCalledWith(actualizada);
    expect(resultado).toEqual(actualizada);
  });

  it('C08: rechaza actualizar una persona inexistente', async () => {
    // ARRANGE
    const id = ejemplo().id_persona;
    const dto: UpdatePersonaDto = { telefono: '0989898980' };
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const resultado = service.update(id, dto);

    // ASSERT
    await expect(resultado).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
    expect(repo.merge).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C09: elimina una persona existente', async () => {
    // ARRANGE
    const persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);

    // ACT
    const resultado = await service.remove(persona.id_persona);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_persona: persona.id_persona,
    });
    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual({ message: 'Persona eliminada correctamente' });
  });

  it('C10: rechaza eliminar una persona inexistente', async () => {
    // ARRANGE
    const id = ejemplo().id_persona;
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const resultado = service.remove(id);

    // ASSERT
    await expect(resultado).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
