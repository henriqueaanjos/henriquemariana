
import {
    defineContract,
    enumType,
    member,
} from "@prisma/orm-postgres/contract-builder";

export const RSVPStatus = enumType(
    "RSVPStatus",
    {
        codecId: "pg/text@1",
        nativeType: "text",
    } as const,
    member("PENDING", "PENDING"),
    member("CONFIRMED", "CONFIRMED"),
    member("DECLINED", "DECLINED"),
);

export const AgeGroup = enumType(
    "AgeGroup",
    {
        codecId: "pg/text@1",
        nativeType: "text",
    } as const,
    member("ADULT", "ADULT"),
    member("CHILD_4_7", "CHILD_4_7"),
    member("CHILD_UNDER_4", "CHILD_UNDER_4"),
);

export const contract = defineContract({}, ({ field, model, rel }) => {
    const Photo = model("Photo", {
        fields: {
            id: field.id.uuidv7String(),

            userName: field.text(),
            name: field.text(),
            url: field.text(),
            storageKey: field.text().optional(),

            createdAt: field.temporal.createdAtString(),
            updatedAt: field.temporal.updatedAtString(),
        },
    });

    const Message = model("Message", {
        fields: {
            id: field.id.uuidv7String(),

            name: field.text(),
            message: field.text(),

            createdAt: field.temporal.createdAtString(),
            updatedAt: field.temporal.updatedAtString(),
        },
    });

    const Songs = model("Songs", {
        fields: {
            id: field.id.uuidv7String(),

            trackId: field.text().unique(),
            title: field.text(),
            artist: field.text(),
            album: field.text().optional(),
            artworkUrl: field.text().optional(),
            previewUrl: field.text().optional(),
            itunesUrl: field.text().optional(),

            likes: field.int().default(0),

            createdAt: field.temporal.createdAtString(),
            updatedAt: field.temporal.updatedAtString(),
        },
    });

    const Family = model("Family", {
        fields: {
            id: field.id.uuidv7String(),

            code: field.text().unique(),
            name: field.text(),

            createdAt: field.temporal.createdAtString(),
            updatedAt: field.temporal.updatedAtString(),
        },
    });

    const FamilyMember = model("FamilyMember", {
        fields: {
            id: field.id.uuidv7String(),

            familyId: field.uuidString(),
            name: field.text(),

            phone: field.text().optional(),

            status: field.namedType(RSVPStatus).default(
                RSVPStatus.members.PENDING,
            ),
             ageGroup: field.namedType(AgeGroup).default(
                AgeGroup.members.ADULT,
            ),
            checkedInAt: field.temporal.timestamptzString().optional(),
            NumMesa: field.int().optional(),

            createdAt: field.temporal.createdAtString(),
            updatedAt: field.temporal.updatedAtString(),
        },
    });

    const GiftItem = model("GiftItem", {
        fields: {
            id: field.id.uuidv7String(),

            name: field.text(),
            suggestedModel: field.text(),

            reservedBy: field.text().optional(),
            reservedAt: field.temporal.timestamptzString().optional(),

            createdAt: field.temporal.createdAtString(),
            updatedAt: field.temporal.updatedAtString(),
        },
    });

    const SeatingTable = model("SeatingTable", {
        fields: {
            id: field.id.uuidv7String(),

            number: field.int().unique(),
            positionX: field.float().default(50),
            positionY: field.float().default(50),

            createdAt: field.temporal.createdAtString(),
            updatedAt: field.temporal.updatedAtString(),
        },
    });

    const SeatingSettings = model("SeatingSettings", {
        fields: {
            id: field.id.uuidv7String(),

            maxGuestsPerTable: field.int().default(10),

            createdAt: field.temporal.createdAtString(),
            updatedAt: field.temporal.updatedAtString(),
        },
    });

    return {
        enums: {
            RSVPStatus,
            AgeGroup,
        },

        models: {
            Photo: Photo.relations({}),

            Message: Message.relations({}),

            Songs: Songs.relations({}),

            GiftItem: GiftItem.relations({}),

            SeatingTable: SeatingTable.relations({}),

            SeatingSettings: SeatingSettings.relations({}),

            Family: Family.relations({
                members: rel.hasMany(FamilyMember, {
                    by: "familyId",
                }),
            }),

            FamilyMember: FamilyMember.relations({
                family: rel.belongsTo(Family, {
                    from: "familyId",
                    to: "id",
                }).sql({
                    fk: {
                        name: "FamilyMember_familyId_fkey",
                        onDelete: "cascade",
                    },
                }),
            }),
        },
    };
});