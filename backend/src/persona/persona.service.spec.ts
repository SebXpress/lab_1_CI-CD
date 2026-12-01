import { Test, TestingModule } from '@nestjs/testing';
import { PersonaService } from './persona.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { Persona } from './entities/persona.entity';

describe('PersonaService', () => {
  let service: PersonaService;
  const repository = {
    findOneBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repository },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('responde 404 cuando no existe la persona', async () => {
    repository.findOneBy.mockResolvedValue(null);
    await expect(service.findOne('id-inexistente')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('responde 409 ante una identificacion duplicada', async () => {
    repository.create.mockReturnValue({});
    repository.save.mockRejectedValue(
      new QueryFailedError(
        'INSERT',
        [],
        Object.assign(new Error('duplicate'), { code: '23505' }),
      ),
    );
    await expect(
      service.create({
        nombres: 'Ana',
        apellidos: 'Perez',
        identificacion: 'PRUEBA',
        correo: 'ana@example.com',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('responde 404 al eliminar una persona inexistente', async () => {
    repository.delete.mockResolvedValue({ affected: 0 });
    await expect(service.remove('id-inexistente')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('responde 409 al eliminar una persona vinculada a un usuario', async () => {
    repository.delete.mockRejectedValue(
      new QueryFailedError(
        'DELETE',
        [],
        Object.assign(new Error('foreign key'), { code: '23503' }),
      ),
    );
    await expect(service.remove('id-relacionado')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
});
