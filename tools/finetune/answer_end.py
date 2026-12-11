"""T-MOB-05e (D-130 g): the same first-object boundary as Swift's AnswerEnd."""


class AnswerEnd:
    def __init__(self):
        self.depth = 0
        self.in_string = False
        self.escaped = False
        self.ended = False

    def keep(self, piece):
        if self.ended:
            return ""
        for i, char in enumerate(piece):
            if self.depth == 0:
                if char == "{":
                    self.depth = 1
            elif self.in_string:
                if self.escaped:
                    self.escaped = False
                elif char == "\\":
                    self.escaped = True
                elif char == '"':
                    self.in_string = False
            elif char == '"':
                self.in_string = True
            elif char == "{":
                self.depth += 1
            elif char == "}":
                self.depth -= 1
                if self.depth == 0:
                    self.ended = True
                    return piece[:i + 1]
        return piece
